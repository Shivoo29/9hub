/*
 * MineHub Core - API Client
 *
 * Connects to MineHub web platform for coordination and reporting.
 *
 * Copyright (C) 2025 MineHub
 */

#ifndef API_CLIENT_HPP
#define API_CLIENT_HPP

#include <string>
#include <vector>
#include <functional>
#include <thread>
#include <atomic>
#include <mutex>

namespace minehub {

// Mining request from platform
struct PlatformMiningRequest {
    std::string id;
    std::string community_id;
    std::string cryptocurrency;
    uint64_t requested_hashrate;
    int duration_minutes;
    std::string status;
};

// Mining stats to report
struct MiningStats {
    std::string request_id;
    double hashrate;           // Hashes per second
    uint64_t shares_found;
    uint64_t shares_accepted;
    double total_mined;
    double cpu_temp;
    double gpu_temp;
    double power_watts;
};

// Lending stats to report
struct LendingStats {
    uint64_t cpu_usage_seconds;
    uint64_t gpu_usage_seconds;
    double earnings;
};

class APIClient {
public:
    APIClient(const std::string& api_endpoint, const std::string& auth_token);
    ~APIClient();

    // Connect to platform
    bool connect();

    // Disconnect
    void disconnect();

    // Authenticate
    bool authenticate();

    // Get mining requests assigned to this node
    std::vector<PlatformMiningRequest> get_mining_requests();

    // Report mining statistics
    bool report_mining_stats(const MiningStats& stats);

    // Report lend statistics
    bool report_lending_stats(const LendingStats& stats);

    // Update node status
    bool update_node_status(const std::string& status);

    // Get hardware profile from platform
    bool sync_hardware_profile();

    // Check if connected
    bool is_connected() const { return connected_.load(); }

    // Set error callback
    using ErrorCallback = std::function<void(const std::string&)>;
    void set_error_callback(ErrorCallback callback);

private:
    // HTTP request helpers
    std::string http_get(const std::string& path);
    std::string http_post(const std::string& path, const std::string& data);

    // WebSocket connection (for real-time updates)
    void websocket_thread();

    std::string api_endpoint_;
    std::string auth_token_;

    std::atomic<bool> connected_{false};
    std::atomic<bool> running_{false};

    std::thread ws_thread_;
    ErrorCallback error_callback_;

    mutable std::mutex mutex_;
};

} // namespace minehub

#endif // API_CLIENT_HPP
