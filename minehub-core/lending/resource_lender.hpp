/*
 * MineHub Core - Resource Lending System
 *
 * Securely lends CPU/GPU resources to other users with sandboxing.
 *
 * Copyright (C) 2025 MineHub
 */

#ifndef RESOURCE_LENDER_HPP
#define RESOURCE_LENDER_HPP

#include <string>
#include <vector>
#include <atomic>
#include <thread>
#include <mutex>
#include <chrono>
#include <functional>

namespace minehub {

// Lending request from platform
struct LendingRequest {
    std::string id;
    std::string borrower_id;
    std::string resource_type;  // "cpu", "gpu", "both"
    int cpu_cores;
    int gpu_devices;
    int duration_minutes;
    double price_per_hour;
    std::string workload_hash;  // Hash of the workload to execute
};

// Active lending session
struct LendingSession {
    std::string id;
    LendingRequest request;
    std::chrono::steady_clock::time_point start_time;
    std::chrono::steady_clock::time_point end_time;
    pid_t container_pid;
    std::string container_id;
    uint64_t cpu_time_used;
    uint64_t gpu_time_used;
    double earnings;
    std::string status;  // "running", "completed", "failed"
};

// Resource limits for sandboxing
struct ResourceLimits {
    int max_cpu_cores;
    int max_gpu_devices;
    uint64_t max_memory_mb;
    uint64_t max_disk_mb;
    int max_network_kbps;
    int max_duration_minutes;
    bool allow_network;
    bool allow_disk_write;
};

// Security policy
struct SecurityPolicy {
    bool enable_seccomp;       // Syscall filtering
    bool enable_namespaces;    // PID/Network/Mount isolation
    bool enable_cgroups;       // Resource limits
    bool enable_apparmor;      // Mandatory access control
    std::vector<std::string> allowed_syscalls;
    std::vector<std::string> blocked_syscalls;
};

class ResourceLender {
public:
    ResourceLender(const ResourceLimits& limits, const SecurityPolicy& policy);
    ~ResourceLender();

    // Start lending service
    bool start();

    // Stop lending service
    void stop();

    // Accept a lending request
    bool accept_request(const LendingRequest& request);

    // Get active sessions
    std::vector<LendingSession> get_active_sessions() const;

    // Get total earnings
    double get_total_earnings() const;

    // Set session completion callback
    using SessionCallback = std::function<void(const LendingSession&)>;
    void set_session_callback(SessionCallback callback);

    // Emergency stop all sessions
    void emergency_stop_all();

private:
    // Create sandboxed container
    bool create_container(LendingSession& session);

    // Start container
    bool start_container(LendingSession& session);

    // Stop container
    void stop_container(LendingSession& session);

    // Monitor session
    void monitor_session(LendingSession& session);

    // Apply resource limits
    bool apply_cgroup_limits(pid_t pid, const ResourceLimits& limits);

    // Setup namespaces
    bool setup_namespaces(const SecurityPolicy& policy);

    // Apply seccomp filter
    bool apply_seccomp_filter(const SecurityPolicy& policy);

    // Monitoring thread
    void monitoring_thread();

    ResourceLimits limits_;
    SecurityPolicy policy_;

    std::vector<LendingSession> sessions_;
    mutable std::mutex sessions_mutex_;

    std::atomic<bool> running_{false};
    std::thread monitor_thread_;

    SessionCallback session_callback_;

    double total_earnings_{0.0};
};

} // namespace minehub

#endif // RESOURCE_LENDER_HPP
