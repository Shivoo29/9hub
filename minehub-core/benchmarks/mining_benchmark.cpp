/*
 * MineHub Core - Mining Benchmark
 *
 * Performance benchmarking tool for mining algorithms.
 *
 * Copyright (C) 2025 MineHub
 */

#include "../engine/algorithms/sha256_miner.hpp"
#include <iostream>
#include <chrono>
#include <iomanip>
#include <vector>

using namespace minehub;

// Benchmark configuration
struct BenchmarkConfig {
    int duration_seconds;
    int num_threads;
    bool test_cpu;
    bool test_gpu;
    bool verbose;
};

// Benchmark results
struct BenchmarkResults {
    std::string algorithm;
    std::string device;
    double hashrate;           // Hashes per second
    double hashrate_per_core;  // Hashes per second per core
    uint64_t total_hashes;
    double duration_seconds;
};

void print_separator() {
    std::cout << std::string(80, '=') << std::endl;
}

void print_results(const BenchmarkResults& results) {
    std::cout << std::fixed << std::setprecision(2);
    std::cout << "Algorithm:       " << results.algorithm << std::endl;
    std::cout << "Device:          " << results.device << std::endl;
    std::cout << "Duration:        " << results.duration_seconds << " seconds" << std::endl;
    std::cout << "Total hashes:    " << results.total_hashes << std::endl;
    std::cout << "Hashrate:        " << results.hashrate << " H/s" << std::endl;
    std::cout << "                 " << results.hashrate / 1000.0 << " KH/s" << std::endl;
    std::cout << "                 " << results.hashrate / 1000000.0 << " MH/s" << std::endl;

    if (results.hashrate_per_core > 0) {
        std::cout << "Per core:        " << results.hashrate_per_core << " H/s" << std::endl;
    }
}

BenchmarkResults benchmark_sha256_cpu(const BenchmarkConfig& config) {
    BenchmarkResults results;
    results.algorithm = "SHA-256";
    results.device = "CPU";

    std::cout << "Benchmarking SHA-256 (CPU)..." << std::endl;

    SHA256Miner miner;

    // Create benchmark work
    Work work;
    work.data.resize(80, 0);
    work.target.resize(32, 0);  // Impossible target (just benchmark hashing)
    work.nonce_start = 0;
    work.nonce_end = UINT64_MAX;

    auto start = std::chrono::high_resolution_clock::now();
    auto end_time = start + std::chrono::seconds(config.duration_seconds);

    uint64_t total_hashes = 0;

    // Benchmark loop
    while (std::chrono::high_resolution_clock::now() < end_time) {
        // Mine for 1 million hashes at a time
        uint64_t batch_size = 1000000;
        MiningResult result = miner.mine(work, total_hashes, total_hashes + batch_size);

        total_hashes += result.hashes_computed;

        if (config.verbose && total_hashes % 10000000 == 0) {
            std::cout << "  Hashes: " << total_hashes / 1000000 << "M" << std::endl;
        }
    }

    auto end = std::chrono::high_resolution_clock::now();
    auto duration = std::chrono::duration<double>(end - start);

    results.total_hashes = total_hashes;
    results.duration_seconds = duration.count();
    results.hashrate = total_hashes / duration.count();
    results.hashrate_per_core = results.hashrate / config.num_threads;

    return results;
}

void benchmark_system_info() {
    std::cout << "=== System Information ===" << std::endl << std::endl;

    // CPU info
    std::cout << "CPU:" << std::endl;

#ifdef __linux__
    std::ifstream cpuinfo("/proc/cpuinfo");
    std::string line;
    int cores = 0;
    std::string model;

    while (std::getline(cpuinfo, line)) {
        if (line.find("model name") != std::string::npos) {
            size_t pos = line.find(':');
            if (pos != std::string::npos && model.empty()) {
                model = line.substr(pos + 2);
            }
        } else if (line.find("processor") != std::string::npos) {
            cores++;
        }
    }

    std::cout << "  Model: " << model << std::endl;
    std::cout << "  Cores: " << cores << std::endl;
#else
    std::cout << "  (CPU detection not implemented for this platform)" << std::endl;
#endif

    std::cout << std::endl;

    // Memory info
    std::cout << "Memory:" << std::endl;

#ifdef __linux__
    std::ifstream meminfo("/proc/meminfo");
    while (std::getline(meminfo, line)) {
        if (line.find("MemTotal:") != std::string::npos) {
            std::cout << "  " << line << std::endl;
            break;
        }
    }
#else
    std::cout << "  (Memory detection not implemented for this platform)" << std::endl;
#endif

    std::cout << std::endl;
}

void run_all_benchmarks(const BenchmarkConfig& config) {
    print_separator();
    std::cout << "MineHub Core - Mining Benchmark" << std::endl;
    print_separator();
    std::cout << std::endl;

    benchmark_system_info();

    print_separator();
    std::cout << "=== Benchmark Configuration ===" << std::endl;
    std::cout << "Duration:     " << config.duration_seconds << " seconds" << std::endl;
    std::cout << "Threads:      " << config.num_threads << std::endl;
    std::cout << "Test CPU:     " << (config.test_cpu ? "Yes" : "No") << std::endl;
    std::cout << "Test GPU:     " << (config.test_gpu ? "Yes" : "No") << std::endl;
    print_separator();
    std::cout << std::endl;

    std::vector<BenchmarkResults> all_results;

    // CPU benchmarks
    if (config.test_cpu) {
        print_separator();
        std::cout << "=== CPU Benchmarks ===" << std::endl;
        print_separator();
        std::cout << std::endl;

        auto sha256_results = benchmark_sha256_cpu(config);
        all_results.push_back(sha256_results);

        print_separator();
        print_results(sha256_results);
        print_separator();
        std::cout << std::endl;
    }

    // GPU benchmarks
    if (config.test_gpu) {
        print_separator();
        std::cout << "=== GPU Benchmarks ===" << std::endl;
        print_separator();
        std::cout << std::endl;

        std::cout << "GPU benchmarks require CUDA/OpenCL support" << std::endl;
        std::cout << "(Not implemented in this benchmark)" << std::endl;

        print_separator();
        std::cout << std::endl;
    }

    // Summary
    print_separator();
    std::cout << "=== Benchmark Summary ===" << std::endl;
    print_separator();
    std::cout << std::endl;

    std::cout << std::left << std::setw(20) << "Algorithm"
              << std::setw(15) << "Device"
              << std::setw(20) << "Hashrate (MH/s)" << std::endl;
    std::cout << std::string(55, '-') << std::endl;

    for (const auto& result : all_results) {
        std::cout << std::fixed << std::setprecision(2);
        std::cout << std::setw(20) << result.algorithm
                  << std::setw(15) << result.device
                  << std::setw(20) << (result.hashrate / 1000000.0) << std::endl;
    }

    print_separator();
}

void print_usage(const char* program) {
    std::cout << "Usage: " << program << " [options]\n\n"
              << "Options:\n"
              << "  -d, --duration SECONDS   Benchmark duration (default: 30)\n"
              << "  -t, --threads N          Number of threads (default: 1)\n"
              << "  --cpu                    Benchmark CPU only\n"
              << "  --gpu                    Benchmark GPU only\n"
              << "  -v, --verbose            Verbose output\n"
              << "  -h, --help               Show this help\n"
              << std::endl;
}

int main(int argc, char* argv[]) {
    BenchmarkConfig config;
    config.duration_seconds = 30;
    config.num_threads = 1;
    config.test_cpu = true;
    config.test_gpu = false;
    config.verbose = false;

    // Parse command line arguments
    for (int i = 1; i < argc; i++) {
        std::string arg = argv[i];

        if (arg == "-h" || arg == "--help") {
            print_usage(argv[0]);
            return 0;
        } else if (arg == "-d" || arg == "--duration") {
            if (i + 1 < argc) {
                config.duration_seconds = std::stoi(argv[++i]);
            }
        } else if (arg == "-t" || arg == "--threads") {
            if (i + 1 < argc) {
                config.num_threads = std::stoi(argv[++i]);
            }
        } else if (arg == "--cpu") {
            config.test_cpu = true;
            config.test_gpu = false;
        } else if (arg == "--gpu") {
            config.test_cpu = false;
            config.test_gpu = true;
        } else if (arg == "-v" || arg == "--verbose") {
            config.verbose = true;
        }
    }

    run_all_benchmarks(config);

    return 0;
}
