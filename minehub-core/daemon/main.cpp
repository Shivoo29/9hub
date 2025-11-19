/*
 * MineHub Core - Main Mining Daemon
 *
 * Main entry point for the MineHub mining software.
 * Coordinates mining engine, hardware monitor, and pool connections.
 *
 * Copyright (C) 2025 MineHub
 */

#include <iostream>
#include <fstream>
#include <csignal>
#include <unistd.h>
#include <getopt.h>
#include <atomic>

#include "../engine/mining_engine.hpp"
#include "../monitor/hardware_monitor.hpp"
#include "../engine/pool/stratum_client.hpp"

#ifdef ENABLE_CUDA
#include "../gpu/cuda/sha256_cuda.cuh"
#endif

using namespace minehub;

// Global state
std::atomic<bool> g_running{true};
HardwareMonitor* g_monitor = nullptr;

// Signal handler
void signal_handler(int signal)
{
    std::cout << "\nReceived signal " << signal << ", shutting down..." << std::endl;
    g_running.store(false);
}

// Configuration structure
struct DaemonConfig {
    std::string mode = "mine";  // "mine", "lend", "hybrid"
    std::string algorithm = "sha256";
    std::string pool_url = "";
    std::string wallet_address = "";
    std::string worker_name = "worker1";
    int cpu_threads = 4;
    bool use_gpu = false;
    std::vector<int> gpu_devices;

    // Safety limits
    double max_cpu_temp = 80.0;
    double max_gpu_temp = 85.0;
    double max_power_watts = 300.0;
    double emergency_shutdown_temp = 90.0;

    // API
    bool api_enabled = false;
    std::string api_endpoint = "";
    std::string api_token = "";

    std::string config_file = "/etc/minehub/minehub.toml";
};

// Load configuration from file (simple parser)
bool load_config(const std::string& filename, DaemonConfig& config)
{
    std::ifstream file(filename);
    if (!file) {
        std::cerr << "Warning: Could not open config file: " << filename << std::endl;
        return false;
    }

    std::string line;
    while (std::getline(file, line)) {
        // Skip comments and empty lines
        if (line.empty() || line[0] == '#') {
            continue;
        }

        // Simple key=value parsing
        size_t pos = line.find('=');
        if (pos != std::string::npos) {
            std::string key = line.substr(0, pos);
            std::string value = line.substr(pos + 1);

            // Trim spaces
            key.erase(0, key.find_first_not_of(" \t"));
            key.erase(key.find_last_not_of(" \t") + 1);
            value.erase(0, value.find_first_not_of(" \t\""));
            value.erase(value.find_last_not_of(" \t\"") + 1);

            // Set config values
            if (key == "mode") config.mode = value;
            else if (key == "algorithm") config.algorithm = value;
            else if (key == "pool_url") config.pool_url = value;
            else if (key == "wallet_address") config.wallet_address = value;
            else if (key == "worker_name") config.worker_name = value;
            else if (key == "cpu_threads") config.cpu_threads = std::stoi(value);
            else if (key == "gpu_enabled") config.use_gpu = (value == "true");
            else if (key == "max_cpu_temp") config.max_cpu_temp = std::stod(value);
            else if (key == "max_gpu_temp") config.max_gpu_temp = std::stod(value);
            else if (key == "max_power_watts") config.max_power_watts = std::stod(value);
        }
    }

    return true;
}

// Print usage
void print_usage(const char* program_name)
{
    std::cout << "MineHub Core Mining Daemon v1.0.0\n\n";
    std::cout << "Usage: " << program_name << " [OPTIONS]\n\n";
    std::cout << "Options:\n";
    std::cout << "  -c, --config FILE      Configuration file (default: /etc/minehub/minehub.toml)\n";
    std::cout << "  -m, --mode MODE        Mining mode: mine, lend, hybrid (default: mine)\n";
    std::cout << "  -a, --algorithm ALGO   Mining algorithm: sha256, ethash (default: sha256)\n";
    std::cout << "  -p, --pool URL         Mining pool URL\n";
    std::cout << "  -w, --wallet ADDR      Wallet address\n";
    std::cout << "  -t, --threads NUM      CPU threads (default: 4)\n";
    std::cout << "  -g, --gpu              Enable GPU mining\n";
    std::cout << "  -d, --device ID        GPU device ID (can be used multiple times)\n";
    std::cout << "  -h, --help             Show this help message\n";
    std::cout << "  -v, --version          Show version information\n";
    std::cout << "\nExample:\n";
    std::cout << "  " << program_name << " -p stratum+tcp://pool.example.com:3333 \\\n";
    std::cout << "           -w bc1qyour_wallet_address -t 8 -g -d 0\n";
}

// Main function
int main(int argc, char* argv[])
{
    DaemonConfig config;

    // Parse command line arguments
    static struct option long_options[] = {
        {"config",    required_argument, 0, 'c'},
        {"mode",      required_argument, 0, 'm'},
        {"algorithm", required_argument, 0, 'a'},
        {"pool",      required_argument, 0, 'p'},
        {"wallet",    required_argument, 0, 'w'},
        {"threads",   required_argument, 0, 't'},
        {"gpu",       no_argument,       0, 'g'},
        {"device",    required_argument, 0, 'd'},
        {"help",      no_argument,       0, 'h'},
        {"version",   no_argument,       0, 'v'},
        {0, 0, 0, 0}
    };

    int option_index = 0;
    int c;

    while ((c = getopt_long(argc, argv, "c:m:a:p:w:t:gd:hv", long_options, &option_index)) != -1) {
        switch (c) {
        case 'c':
            config.config_file = optarg;
            break;
        case 'm':
            config.mode = optarg;
            break;
        case 'a':
            config.algorithm = optarg;
            break;
        case 'p':
            config.pool_url = optarg;
            break;
        case 'w':
            config.wallet_address = optarg;
            break;
        case 't':
            config.cpu_threads = std::atoi(optarg);
            break;
        case 'g':
            config.use_gpu = true;
            break;
        case 'd':
            config.gpu_devices.push_back(std::atoi(optarg));
            break;
        case 'h':
            print_usage(argv[0]);
            return 0;
        case 'v':
            std::cout << "MineHub Core v1.0.0" << std::endl;
            return 0;
        default:
            print_usage(argv[0]);
            return 1;
        }
    }

    // Load configuration file
    load_config(config.config_file, config);

    // Print banner
    std::cout << "╔═══════════════════════════════════════╗\n";
    std::cout << "║     MineHub Core Mining Daemon       ║\n";
    std::cout << "║           Version 1.0.0              ║\n";
    std::cout << "╚═══════════════════════════════════════╝\n\n";

    std::cout << "Configuration:\n";
    std::cout << "  Mode: " << config.mode << "\n";
    std::cout << "  Algorithm: " << config.algorithm << "\n";
    std::cout << "  CPU Threads: " << config.cpu_threads << "\n";
    std::cout << "  GPU Enabled: " << (config.use_gpu ? "Yes" : "No") << "\n";

#ifdef ENABLE_CUDA
    if (config.use_gpu) {
        int gpu_count = cuda_get_device_count();
        std::cout << "  GPUs Available: " << gpu_count << "\n";

        for (int i = 0; i < gpu_count; i++) {
            CUDADeviceInfo info;
            cuda_get_device_info(i, &info);
            std::cout << "    GPU " << i << ": " << info.name << " ("
                     << info.total_memory / (1024*1024) << " MB)\n";
        }
    }
#endif

    std::cout << "\n";

    // Setup signal handlers
    signal(SIGINT, signal_handler);
    signal(SIGTERM, signal_handler);

    // Initialize hardware monitor
    SafetyLimits safety_limits;
    safety_limits.max_cpu_temp = config.max_cpu_temp;
    safety_limits.max_gpu_temp = config.max_gpu_temp;
    safety_limits.max_power_watts = config.max_power_watts;
    safety_limits.emergency_shutdown_temp = config.emergency_shutdown_temp;
    safety_limits.enable_thermal_protection = true;
    safety_limits.enable_power_limit = true;
    safety_limits.auto_fan_control = false;

    HardwareMonitor monitor(safety_limits);
    g_monitor = &monitor;

    // Setup alert callback
    monitor.set_alert_callback([](const HardwareAlert& alert) {
        const char* levels[] = {"NORMAL", "WARNING", "CRITICAL", "EMERGENCY"};
        std::cout << "[" << levels[(int)alert.level] << "] "
                 << alert.component << ": " << alert.message
                 << " (" << alert.value << " / " << alert.threshold << ")\n";
    });

    // Setup emergency shutdown callback
    monitor.set_shutdown_callback([](const std::string& reason) {
        std::cerr << "EMERGENCY SHUTDOWN: " << reason << std::endl;
        g_running.store(false);
    });

    // Start hardware monitoring
    std::cout << "Starting hardware monitor...\n";
    if (!monitor.start()) {
        std::cerr << "Failed to start hardware monitor\n";
        return 1;
    }

    // Initialize mining engine if in mining mode
    if (config.mode == "mine" || config.mode == "hybrid") {
        if (config.pool_url.empty() || config.wallet_address.empty()) {
            std::cerr << "Error: Pool URL and wallet address required for mining mode\n";
            std::cerr << "Use -p and -w options or configure in config file\n";
            return 1;
        }

        std::cout << "Connecting to pool: " << config.pool_url << "\n";
        std::cout << "Wallet: " << config.wallet_address << "\n";
        std::cout << "Worker: " << config.worker_name << "\n\n";

        // TODO: Initialize mining engine and stratum client
        std::cout << "Mining engine initialization would happen here\n";
        std::cout << "(Full implementation in progress)\n\n";
    }

    // Main loop
    std::cout << "Mining daemon running. Press Ctrl+C to stop.\n\n";

    uint64_t iteration = 0;
    while (g_running.load()) {
        // Sleep for 5 seconds
        sleep(5);

        // Print status every 30 seconds
        if (iteration % 6 == 0) {
            auto cpu = monitor.get_cpu_metrics();
            auto gpus = monitor.get_gpu_metrics();
            auto sys = monitor.get_system_metrics();

            std::cout << "--- Status ---\n";
            std::cout << "CPU: " << cpu.temperature_celsius << "°C, "
                     << cpu.usage_percent << "% usage\n";

            for (const auto& gpu : gpus) {
                std::cout << gpu.name << ": " << gpu.temperature_celsius << "°C, "
                         << gpu.usage_percent << "% usage, "
                         << gpu.power_watts << "W\n";
            }

            std::cout << "Power: " << sys.power_total_watts << "W\n";
            std::cout << "RAM: " << sys.ram_used_mb << " / " << sys.ram_total_mb << " MB\n";
            std::cout << "Safe: " << (monitor.is_safe() ? "Yes" : "NO!") << "\n";
            std::cout << "Uptime: " << monitor.get_uptime_seconds() << "s\n\n";
        }

        iteration++;
    }

    // Cleanup
    std::cout << "\nShutting down...\n";
    monitor.stop();

    std::cout << "Goodbye!\n";
    return 0;
}
