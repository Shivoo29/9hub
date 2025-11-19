/*
 * MineHub Core - Mining Engine Header
 *
 * Main mining engine with support for multiple algorithms.
 *
 * Copyright (C) 2025 MineHub
 */

#ifndef MINING_ENGINE_HPP
#define MINING_ENGINE_HPP

#include <string>
#include <vector>
#include <memory>
#include <atomic>
#include <thread>
#include <functional>

namespace minehub {

// Mining algorithm types
enum class Algorithm {
    SHA256,      // Bitcoin, Bitcoin Cash
    ETHASH,      // Ethereum
    RANDOMX,     // Monero
    SCRYPT,      // Litecoin
    EQUIHASH     // Zcash
};

// Mining work unit
struct Work {
    std::vector<uint8_t> data;        // Block header data
    std::vector<uint8_t> target;      // Mining target (difficulty)
    uint64_t nonce_start;             // Starting nonce
    uint64_t nonce_end;               // Ending nonce
    uint32_t timestamp;               // Block timestamp
    std::string job_id;               // Pool job ID
};

// Mining result (valid share)
struct Share {
    std::vector<uint8_t> hash;        // Resulting hash
    uint64_t nonce;                   // Valid nonce
    uint32_t timestamp;               // When found
    std::string job_id;               // Job ID
    double difficulty;                // Share difficulty
};

// Mining statistics
struct MiningStats {
    std::atomic<uint64_t> hashes_computed{0};
    std::atomic<uint64_t> shares_found{0};
    std::atomic<uint64_t> shares_accepted{0};
    std::atomic<uint64_t> shares_rejected{0};
    std::atomic<double> hashrate{0.0};  // Hashes per second
    std::atomic<uint64_t> uptime_seconds{0};
    std::atomic<double> efficiency{0.0}; // Accepted / Found
};

// Mining engine configuration
struct MiningConfig {
    Algorithm algorithm;
    int cpu_threads;
    bool use_gpu;
    std::vector<int> gpu_devices;
    int priority;  // Thread priority
    bool auto_tune;
    double power_limit; // Watts
};

// Mining engine class
class MiningEngine {
public:
    MiningEngine(const MiningConfig& config);
    ~MiningEngine();

    // Start mining
    bool start();

    // Stop mining
    void stop();

    // Submit new work
    void submit_work(const Work& work);

    // Get current statistics
    MiningStats get_stats() const;

    // Set share callback (called when valid share found)
    using ShareCallback = std::function<void(const Share&)>;
    void set_share_callback(ShareCallback callback);

    // Set hashrate callback (called periodically)
    using HashrateCallback = std::function<void(double)>;
    void set_hashrate_callback(HashrateCallback callback);

    // Check if mining is active
    bool is_running() const { return running_.load(); }

    // Get supported algorithms
    static std::vector<Algorithm> get_supported_algorithms();

    // Get algorithm name
    static std::string get_algorithm_name(Algorithm algo);

private:
    // Worker thread function
    void worker_thread(int thread_id);

    // Mine using CPU
    void mine_cpu(const Work& work, int thread_id);

    // Mine using GPU
    void mine_gpu(const Work& work, int gpu_id);

    // Update hashrate statistics
    void update_hashrate();

    // Kernel module interface
    int allocate_cpu_cores();
    int allocate_gpu(int gpu_id);
    void release_resources();

    MiningConfig config_;
    std::atomic<bool> running_{false};
    std::vector<std::thread> workers_;

    Work current_work_;
    std::mutex work_mutex_;
    std::condition_variable work_cv_;

    MiningStats stats_;
    ShareCallback share_callback_;
    HashrateCallback hashrate_callback_;

    int kernel_fd_{-1};  // Kernel module file descriptor
    std::chrono::steady_clock::time_point start_time_;
};

} // namespace minehub

#endif // MINING_ENGINE_HPP
