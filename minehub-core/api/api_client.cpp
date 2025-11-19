/*
 * MineHub Core - API Client Implementation
 *
 * Connects to MineHub web platform for coordination and reporting.
 *
 * Copyright (C) 2025 MineHub
 */

#include "api_client.hpp"
#include <curl/curl.h>
#include <iostream>
#include <sstream>
#include <cstring>

namespace minehub {

// CURL write callback
static size_t write_callback(void* contents, size_t size, size_t nmemb, void* userp) {
    ((std::string*)userp)->append((char*)contents, size * nmemb);
    return size * nmemb;
}

APIClient::APIClient(const std::string& api_endpoint, const std::string& auth_token)
    : api_endpoint_(api_endpoint),
      auth_token_(auth_token)
{
    // Initialize CURL
    curl_global_init(CURL_GLOBAL_DEFAULT);
}

APIClient::~APIClient() {
    disconnect();
    curl_global_cleanup();
}

bool APIClient::connect() {
    if (connected_.load()) {
        return true;
    }

    // Test connection by authenticating
    if (!authenticate()) {
        return false;
    }

    connected_.store(true);

    // Start WebSocket thread for real-time updates
    running_.store(true);
    ws_thread_ = std::thread(&APIClient::websocket_thread, this);

    std::cout << "Connected to MineHub platform: " << api_endpoint_ << std::endl;
    return true;
}

void APIClient::disconnect() {
    running_.store(false);

    if (ws_thread_.joinable()) {
        ws_thread_.join();
    }

    connected_.store(false);
}

bool APIClient::authenticate() {
    std::ostringstream body;
    body << "{\"token\":\"" << auth_token_ << "\"}";

    std::string response = http_post("/api/v1/auth/verify", body.str());

    if (response.empty()) {
        std::cerr << "Failed to authenticate with platform" << std::endl;
        return false;
    }

    // Check if response contains success
    bool success = response.find("\"success\":true") != std::string::npos ||
                   response.find("\"valid\":true") != std::string::npos;

    if (success) {
        std::cout << "Successfully authenticated with platform" << std::endl;
    } else {
        std::cerr << "Authentication failed: Invalid token" << std::endl;
    }

    return success;
}

std::vector<PlatformMiningRequest> APIClient::get_mining_requests() {
    std::vector<PlatformMiningRequest> requests;

    std::string response = http_get("/api/v1/mining/requests/assigned");

    if (response.empty()) {
        return requests;
    }

    // Parse JSON response (simple parsing)
    // Format: {"requests": [{"id": "...", "communityId": "...", ...}, ...]}

    size_t requests_start = response.find("\"requests\":[");
    if (requests_start == std::string::npos) {
        return requests;
    }

    size_t array_start = response.find('[', requests_start);
    size_t array_end = response.find(']', array_start);

    if (array_start == std::string::npos || array_end == std::string::npos) {
        return requests;
    }

    // Simple JSON object parsing
    std::string array_content = response.substr(array_start + 1, array_end - array_start - 1);

    // Split by objects (very simple approach)
    size_t pos = 0;
    while (pos < array_content.length()) {
        size_t obj_start = array_content.find('{', pos);
        if (obj_start == std::string::npos) break;

        size_t obj_end = array_content.find('}', obj_start);
        if (obj_end == std::string::npos) break;

        std::string obj = array_content.substr(obj_start, obj_end - obj_start + 1);

        // Extract fields
        PlatformMiningRequest req;

        // Extract id
        size_t id_pos = obj.find("\"id\":\"");
        if (id_pos != std::string::npos) {
            id_pos += 6;
            size_t id_end = obj.find("\"", id_pos);
            req.id = obj.substr(id_pos, id_end - id_pos);
        }

        // Extract communityId
        size_t cid_pos = obj.find("\"communityId\":\"");
        if (cid_pos != std::string::npos) {
            cid_pos += 15;
            size_t cid_end = obj.find("\"", cid_pos);
            req.community_id = obj.substr(cid_pos, cid_end - cid_pos);
        }

        // Extract cryptocurrency
        size_t crypto_pos = obj.find("\"cryptocurrency\":\"");
        if (crypto_pos != std::string::npos) {
            crypto_pos += 18;
            size_t crypto_end = obj.find("\"", crypto_pos);
            req.cryptocurrency = obj.substr(crypto_pos, crypto_end - crypto_pos);
        }

        // Extract requestedHashrate
        size_t hashrate_pos = obj.find("\"requestedHashrate\":");
        if (hashrate_pos != std::string::npos) {
            hashrate_pos += 20;
            size_t hashrate_end = obj.find_first_of(",}", hashrate_pos);
            req.requested_hashrate = std::stoull(obj.substr(hashrate_pos, hashrate_end - hashrate_pos));
        }

        // Extract durationMinutes
        size_t dur_pos = obj.find("\"durationMinutes\":");
        if (dur_pos != std::string::npos) {
            dur_pos += 18;
            size_t dur_end = obj.find_first_of(",}", dur_pos);
            req.duration_minutes = std::stoi(obj.substr(dur_pos, dur_end - dur_pos));
        }

        // Extract status
        size_t status_pos = obj.find("\"status\":\"");
        if (status_pos != std::string::npos) {
            status_pos += 10;
            size_t status_end = obj.find("\"", status_pos);
            req.status = obj.substr(status_pos, status_end - status_pos);
        }

        requests.push_back(req);
        pos = obj_end + 1;
    }

    return requests;
}

bool APIClient::report_mining_stats(const MiningStats& stats) {
    std::ostringstream body;
    body << "{"
         << "\"requestId\":\"" << stats.request_id << "\","
         << "\"hashrate\":" << stats.hashrate << ","
         << "\"sharesFound\":" << stats.shares_found << ","
         << "\"sharesAccepted\":" << stats.shares_accepted << ","
         << "\"totalMined\":" << stats.total_mined << ","
         << "\"cpuTemp\":" << stats.cpu_temp << ","
         << "\"gpuTemp\":" << stats.gpu_temp << ","
         << "\"powerWatts\":" << stats.power_watts
         << "}";

    std::string response = http_post("/api/v1/mining/stats", body.str());

    if (response.empty()) {
        std::cerr << "Failed to report mining stats" << std::endl;
        return false;
    }

    bool success = response.find("\"success\":true") != std::string::npos;

    if (!success) {
        std::cerr << "Failed to report mining stats: " << response << std::endl;
    }

    return success;
}

bool APIClient::report_lending_stats(const LendingStats& stats) {
    std::ostringstream body;
    body << "{"
         << "\"cpuUsageSeconds\":" << stats.cpu_usage_seconds << ","
         << "\"gpuUsageSeconds\":" << stats.gpu_usage_seconds << ","
         << "\"earnings\":" << stats.earnings
         << "}";

    std::string response = http_post("/api/v1/lending/stats", body.str());

    if (response.empty()) {
        std::cerr << "Failed to report lending stats" << std::endl;
        return false;
    }

    bool success = response.find("\"success\":true") != std::string::npos;

    if (!success) {
        std::cerr << "Failed to report lending stats: " << response << std::endl;
    }

    return success;
}

bool APIClient::update_node_status(const std::string& status) {
    std::ostringstream body;
    body << "{\"status\":\"" << status << "\"}";

    std::string response = http_post("/api/v1/nodes/status", body.str());

    if (response.empty()) {
        std::cerr << "Failed to update node status" << std::endl;
        return false;
    }

    bool success = response.find("\"success\":true") != std::string::npos;
    return success;
}

bool APIClient::sync_hardware_profile() {
    std::string response = http_get("/api/v1/nodes/hardware-profile");

    if (response.empty()) {
        std::cerr << "Failed to sync hardware profile" << std::endl;
        return false;
    }

    // TODO: Parse and apply hardware profile settings
    std::cout << "Hardware profile synced" << std::endl;
    return true;
}

void APIClient::set_error_callback(ErrorCallback callback) {
    error_callback_ = callback;
}

std::string APIClient::http_get(const std::string& path) {
    std::lock_guard<std::mutex> lock(mutex_);

    CURL* curl = curl_easy_init();
    if (!curl) {
        return "";
    }

    std::string response;
    std::string url = api_endpoint_ + path;

    // Set URL
    curl_easy_setopt(curl, CURLOPT_URL, url.c_str());

    // Set authorization header
    struct curl_slist* headers = nullptr;
    std::string auth_header = "Authorization: Bearer " + auth_token_;
    headers = curl_slist_append(headers, auth_header.c_str());
    headers = curl_slist_append(headers, "Content-Type: application/json");
    curl_easy_setopt(curl, CURLOPT_HTTPHEADER, headers);

    // Set write callback
    curl_easy_setopt(curl, CURLOPT_WRITEFUNCTION, write_callback);
    curl_easy_setopt(curl, CURLOPT_WRITEDATA, &response);

    // Set timeout
    curl_easy_setopt(curl, CURLOPT_TIMEOUT, 30L);

    // Perform request
    CURLcode res = curl_easy_perform(curl);

    if (res != CURLE_OK) {
        std::cerr << "HTTP GET failed: " << curl_easy_strerror(res) << std::endl;
        if (error_callback_) {
            error_callback_(std::string("HTTP GET failed: ") + curl_easy_strerror(res));
        }
        response.clear();
    }

    // Cleanup
    curl_slist_free_all(headers);
    curl_easy_cleanup(curl);

    return response;
}

std::string APIClient::http_post(const std::string& path, const std::string& data) {
    std::lock_guard<std::mutex> lock(mutex_);

    CURL* curl = curl_easy_init();
    if (!curl) {
        return "";
    }

    std::string response;
    std::string url = api_endpoint_ + path;

    // Set URL
    curl_easy_setopt(curl, CURLOPT_URL, url.c_str());

    // Set POST
    curl_easy_setopt(curl, CURLOPT_POST, 1L);
    curl_easy_setopt(curl, CURLOPT_POSTFIELDS, data.c_str());

    // Set authorization header
    struct curl_slist* headers = nullptr;
    std::string auth_header = "Authorization: Bearer " + auth_token_;
    headers = curl_slist_append(headers, auth_header.c_str());
    headers = curl_slist_append(headers, "Content-Type: application/json");
    curl_easy_setopt(curl, CURLOPT_HTTPHEADER, headers);

    // Set write callback
    curl_easy_setopt(curl, CURLOPT_WRITEFUNCTION, write_callback);
    curl_easy_setopt(curl, CURLOPT_WRITEDATA, &response);

    // Set timeout
    curl_easy_setopt(curl, CURLOPT_TIMEOUT, 30L);

    // Perform request
    CURLcode res = curl_easy_perform(curl);

    if (res != CURLE_OK) {
        std::cerr << "HTTP POST failed: " << curl_easy_strerror(res) << std::endl;
        if (error_callback_) {
            error_callback_(std::string("HTTP POST failed: ") + curl_easy_strerror(res));
        }
        response.clear();
    }

    // Cleanup
    curl_slist_free_all(headers);
    curl_easy_cleanup(curl);

    return response;
}

void APIClient::websocket_thread() {
    // WebSocket connection for real-time updates
    // This is a placeholder - full WebSocket implementation would require libwebsockets

    while (running_.load()) {
        // Poll for new mining requests every 30 seconds
        std::this_thread::sleep_for(std::chrono::seconds(30));

        if (!connected_.load()) {
            continue;
        }

        // Check for new mining requests
        auto requests = get_mining_requests();

        if (!requests.empty()) {
            std::cout << "Found " << requests.size() << " mining requests from platform" << std::endl;

            // TODO: Notify main daemon about new requests
        }
    }
}

} // namespace minehub
