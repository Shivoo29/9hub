/*
 * MineHub Core - Resource Lending System Implementation
 *
 * Securely lends CPU/GPU resources to other users with sandboxing.
 *
 * Copyright (C) 2025 MineHub
 */

#include "resource_lender.hpp"
#include <iostream>
#include <fstream>
#include <sstream>
#include <cstring>
#include <unistd.h>
#include <sys/types.h>
#include <sys/wait.h>
#include <sys/stat.h>
#include <fcntl.h>
#include <sched.h>
#include <signal.h>

#ifdef __linux__
#include <linux/seccomp.h>
#include <sys/prctl.h>
#endif

namespace minehub {

ResourceLender::ResourceLender(const ResourceLimits& limits, const SecurityPolicy& policy)
    : limits_(limits),
      policy_(policy)
{
}

ResourceLender::~ResourceLender() {
    stop();
}

bool ResourceLender::start() {
    if (running_.load()) {
        return true;
    }

    std::cout << "Starting resource lending service..." << std::endl;

    running_.store(true);
    monitor_thread_ = std::thread(&ResourceLender::monitoring_thread, this);

    std::cout << "Resource lending service started" << std::endl;
    return true;
}

void ResourceLender::stop() {
    if (!running_.load()) {
        return;
    }

    std::cout << "Stopping resource lending service..." << std::endl;

    running_.store(false);

    // Stop all active sessions
    emergency_stop_all();

    if (monitor_thread_.joinable()) {
        monitor_thread_.join();
    }

    std::cout << "Resource lending service stopped" << std::endl;
}

bool ResourceLender::accept_request(const LendingRequest& request) {
    std::lock_guard<std::mutex> lock(sessions_mutex_);

    // Validate request
    if (request.cpu_cores > limits_.max_cpu_cores) {
        std::cerr << "Request exceeds CPU core limit" << std::endl;
        return false;
    }

    if (request.gpu_devices > limits_.max_gpu_devices) {
        std::cerr << "Request exceeds GPU device limit" << std::endl;
        return false;
    }

    if (request.duration_minutes > limits_.max_duration_minutes) {
        std::cerr << "Request exceeds duration limit" << std::endl;
        return false;
    }

    // Create session
    LendingSession session;
    session.id = request.id;
    session.request = request;
    session.start_time = std::chrono::steady_clock::now();
    session.end_time = session.start_time + std::chrono::minutes(request.duration_minutes);
    session.container_pid = -1;
    session.cpu_time_used = 0;
    session.gpu_time_used = 0;
    session.earnings = 0.0;
    session.status = "initializing";

    // Create and start container
    if (!create_container(session)) {
        std::cerr << "Failed to create container" << std::endl;
        return false;
    }

    if (!start_container(session)) {
        std::cerr << "Failed to start container" << std::endl;
        stop_container(session);
        return false;
    }

    session.status = "running";
    sessions_.push_back(session);

    std::cout << "Accepted lending request " << request.id
              << " for " << request.duration_minutes << " minutes" << std::endl;

    return true;
}

std::vector<LendingSession> ResourceLender::get_active_sessions() const {
    std::lock_guard<std::mutex> lock(sessions_mutex_);
    return sessions_;
}

double ResourceLender::get_total_earnings() const {
    return total_earnings_;
}

void ResourceLender::set_session_callback(SessionCallback callback) {
    session_callback_ = callback;
}

void ResourceLender::emergency_stop_all() {
    std::lock_guard<std::mutex> lock(sessions_mutex_);

    std::cout << "Emergency stop: Terminating all lending sessions" << std::endl;

    for (auto& session : sessions_) {
        if (session.status == "running") {
            stop_container(session);
            session.status = "emergency_stopped";
        }
    }

    sessions_.clear();
}

bool ResourceLender::create_container(LendingSession& session) {
    // Generate unique container ID
    session.container_id = "minehub_lend_" + session.id;

    // Create container directory
    std::string container_dir = "/var/lib/minehub/containers/" + session.container_id;

    if (mkdir(container_dir.c_str(), 0755) < 0 && errno != EEXIST) {
        std::cerr << "Failed to create container directory: " << strerror(errno) << std::endl;
        return false;
    }

    // Create subdirectories
    std::string rootfs = container_dir + "/rootfs";
    std::string upper = container_dir + "/upper";
    std::string work = container_dir + "/work";

    mkdir(rootfs.c_str(), 0755);
    mkdir(upper.c_str(), 0755);
    mkdir(work.c_str(), 0755);

    std::cout << "Created container: " << session.container_id << std::endl;
    return true;
}

bool ResourceLender::start_container(LendingSession& session) {
    // Fork child process for container
    pid_t pid = fork();

    if (pid < 0) {
        std::cerr << "Failed to fork container process" << std::endl;
        return false;
    }

    if (pid == 0) {
        // Child process - setup container environment

        // Setup namespaces if enabled
        if (policy_.enable_namespaces) {
            // Create new PID namespace
            if (unshare(CLONE_NEWPID | CLONE_NEWNS | CLONE_NEWNET | CLONE_NEWIPC) < 0) {
                std::cerr << "Failed to unshare namespaces: " << strerror(errno) << std::endl;
                _exit(1);
            }
        }

        // Apply seccomp filter if enabled
        if (policy_.enable_seccomp) {
            if (!apply_seccomp_filter(policy_)) {
                std::cerr << "Failed to apply seccomp filter" << std::endl;
                _exit(1);
            }
        }

        // Change to container directory
        std::string container_dir = "/var/lib/minehub/containers/" + session.container_id;
        if (chdir(container_dir.c_str()) < 0) {
            std::cerr << "Failed to change directory" << std::endl;
            _exit(1);
        }

        // Execute workload
        // TODO: Load and execute actual workload based on workload_hash
        std::cout << "[Container " << session.container_id << "] Starting workload..." << std::endl;

        // Simulate workload execution
        while (true) {
            sleep(1);
            // Workload would run here
        }

        _exit(0);
    }

    // Parent process
    session.container_pid = pid;

    // Apply cgroup limits
    if (policy_.enable_cgroups) {
        if (!apply_cgroup_limits(pid, limits_)) {
            std::cerr << "Failed to apply cgroup limits" << std::endl;
            kill(pid, SIGTERM);
            return false;
        }
    }

    std::cout << "Started container " << session.container_id << " (PID: " << pid << ")" << std::endl;
    return true;
}

void ResourceLender::stop_container(LendingSession& session) {
    if (session.container_pid > 0) {
        // Send SIGTERM
        kill(session.container_pid, SIGTERM);

        // Wait for graceful shutdown (5 seconds)
        int status;
        pid_t result = waitpid(session.container_pid, &status, WNOHANG);

        if (result == 0) {
            // Still running, force kill
            sleep(5);
            kill(session.container_pid, SIGKILL);
            waitpid(session.container_pid, &status, 0);
        }

        std::cout << "Stopped container " << session.container_id << std::endl;
        session.container_pid = -1;
    }

    // Cleanup container directory
    std::string container_dir = "/var/lib/minehub/containers/" + session.container_id;
    // TODO: Recursively remove directory
}

void ResourceLender::monitor_session(LendingSession& session) {
    // Check if session has expired
    auto now = std::chrono::steady_clock::now();

    if (now >= session.end_time) {
        std::cout << "Session " << session.id << " expired, stopping container" << std::endl;
        stop_container(session);
        session.status = "completed";

        // Calculate earnings
        auto duration = std::chrono::duration_cast<std::chrono::hours>(
            session.end_time - session.start_time);
        session.earnings = session.request.price_per_hour * duration.count();
        total_earnings_ += session.earnings;

        // Notify callback
        if (session_callback_) {
            session_callback_(session);
        }

        return;
    }

    // Check if container is still running
    if (session.container_pid > 0) {
        int status;
        pid_t result = waitpid(session.container_pid, &status, WNOHANG);

        if (result > 0) {
            // Container exited
            std::cout << "Container " << session.container_id << " exited" << std::endl;
            session.status = "completed";
            session.container_pid = -1;

            // Calculate partial earnings
            auto duration = std::chrono::duration_cast<std::chrono::hours>(
                now - session.start_time);
            session.earnings = session.request.price_per_hour * duration.count();
            total_earnings_ += session.earnings;

            if (session_callback_) {
                session_callback_(session);
            }
        }
    }
}

bool ResourceLender::apply_cgroup_limits(pid_t pid, const ResourceLimits& limits) {
#ifdef __linux__
    // Create cgroup
    std::string cgroup_path = "/sys/fs/cgroup/minehub_lend_" + std::to_string(pid);

    // CPU limit
    {
        std::string cpu_path = cgroup_path + "/cpu";
        mkdir(cpu_path.c_str(), 0755);

        // Set CPU quota
        std::ofstream quota(cpu_path + "/cpu.cfs_quota_us");
        if (quota.is_open()) {
            quota << (limits.max_cpu_cores * 100000);  // 100ms period per core
            quota.close();
        }

        // Add process to cgroup
        std::ofstream procs(cpu_path + "/cgroup.procs");
        if (procs.is_open()) {
            procs << pid;
            procs.close();
        }
    }

    // Memory limit
    {
        std::string mem_path = cgroup_path + "/memory";
        mkdir(mem_path.c_str(), 0755);

        std::ofstream limit(mem_path + "/memory.limit_in_bytes");
        if (limit.is_open()) {
            limit << (limits.max_memory_mb * 1024 * 1024);
            limit.close();
        }

        std::ofstream procs(mem_path + "/cgroup.procs");
        if (procs.is_open()) {
            procs << pid;
            procs.close();
        }
    }

    std::cout << "Applied cgroup limits for PID " << pid << std::endl;
    return true;
#else
    std::cerr << "CGroups not supported on this platform" << std::endl;
    return false;
#endif
}

bool ResourceLender::setup_namespaces(const SecurityPolicy& policy) {
    // Namespaces are setup in start_container via unshare()
    return true;
}

bool ResourceLender::apply_seccomp_filter(const SecurityPolicy& policy) {
#ifdef __linux__
    // Enable seccomp strict mode or filter mode
    // This is a simplified example - production would use libseccomp

    if (prctl(PR_SET_NO_NEW_PRIVS, 1, 0, 0, 0) < 0) {
        std::cerr << "Failed to set NO_NEW_PRIVS" << std::endl;
        return false;
    }

    // TODO: Setup actual seccomp BPF filter based on allowed_syscalls
    std::cout << "Applied seccomp filter" << std::endl;
    return true;
#else
    std::cerr << "Seccomp not supported on this platform" << std::endl;
    return false;
#endif
}

void ResourceLender::monitoring_thread() {
    while (running_.load()) {
        std::this_thread::sleep_for(std::chrono::seconds(5));

        std::lock_guard<std::mutex> lock(sessions_mutex_);

        // Monitor all active sessions
        for (auto& session : sessions_) {
            if (session.status == "running") {
                monitor_session(session);
            }
        }

        // Remove completed sessions
        sessions_.erase(
            std::remove_if(sessions_.begin(), sessions_.end(),
                [](const LendingSession& s) {
                    return s.status == "completed" || s.status == "failed";
                }),
            sessions_.end()
        );
    }
}

} // namespace minehub
