/*
 * MineHub Core - Stratum Protocol Client
 *
 * Implements Stratum mining protocol for connecting to mining pools.
 *
 * Copyright (C) 2025 MineHub
 */

#ifndef STRATUM_CLIENT_HPP
#define STRATUM_CLIENT_HPP

#include <string>
#include <vector>
#include <functional>
#include <thread>
#include <atomic>
#include <mutex>
#include <queue>

namespace minehub {

// Stratum job from pool
struct StratumJob {
    std::string job_id;
    std::string prevhash;
    std::string coinb1;
    std::string coinb2;
    std::vector<std::string> merkle_branch;
    std::string version;
    std::string nbits;
    std::string ntime;
    bool clean_jobs;
};

// Stratum notification
enum class StratumNotification {
    CONNECTED,
    DISCONNECTED,
    NEW_JOB,
    SHARE_ACCEPTED,
    SHARE_REJECTED,
    DIFFICULTY_CHANGED,
    ERROR
};

// Pool statistics
struct PoolStats {
    std::string pool_url;
    bool connected;
    uint64_t shares_submitted;
    uint64_t shares_accepted;
    uint64_t shares_rejected;
    double current_difficulty;
    uint64_t uptime_seconds;
};

class StratumClient {
public:
    StratumClient(const std::string& pool_url,
                  const std::string& wallet_address,
                  const std::string& worker_name = "worker1");
    ~StratumClient();

    // Connect to pool
    bool connect();

    // Disconnect from pool
    void disconnect();

    // Submit share
    bool submit_share(const std::string& job_id,
                     const std::string& extranonce2,
                     const std::string& ntime,
                     const std::string& nonce);

    // Get current job
    StratumJob get_current_job() const;

    // Get pool statistics
    PoolStats get_stats() const;

    // Check if connected
    bool is_connected() const { return connected_.load(); }

    // Set notification callback
    using NotificationCallback = std::function<void(StratumNotification, const std::string&)>;
    void set_notification_callback(NotificationCallback callback);

    // Set job callback (called when new job arrives)
    using JobCallback = std::function<void(const StratumJob&)>;
    void set_job_callback(JobCallback callback);

private:
    // Network thread
    void network_thread();

    // Parse incoming messages
    void parse_message(const std::string& message);

    // Handle Stratum methods
    void handle_mining_notify(const std::string& params);
    void handle_mining_set_difficulty(const std::string& params);
    void handle_mining_set_extranonce(const std::string& params);

    // Send Stratum message
    bool send_message(const std::string& message);

    // Subscribe to mining
    bool subscribe();

    // Authorize worker
    bool authorize();

    std::string pool_url_;
    std::string wallet_address_;
    std::string worker_name_;

    int socket_fd_;
    std::atomic<bool> connected_{false};
    std::atomic<bool> running_{false};

    std::thread network_thread_;

    StratumJob current_job_;
    mutable std::mutex job_mutex_;

    double current_difficulty_;
    std::string extranonce1_;
    size_t extranonce2_size_;

    PoolStats stats_;
    NotificationCallback notification_callback_;
    JobCallback job_callback_;

    int next_message_id_;
    std::chrono::steady_clock::time_point connect_time_;
};

} // namespace minehub

#endif // STRATUM_CLIENT_HPP
