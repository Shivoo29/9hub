/*
 * MineHub Core - Stratum Pool Protocol Client
 *
 * Implements Stratum mining protocol for pool connections.
 * Handles job distribution, share submission, and difficulty updates.
 *
 * Copyright (C) 2025 MineHub
 */

#include "stratum_client.hpp"
#include <iostream>
#include <sstream>
#include <cstring>
#include <unistd.h>
#include <sys/socket.h>
#include <netinet/in.h>
#include <arpa/inet.h>
#include <netdb.h>
#include <poll.h>

namespace minehub {

// JSON parsing helpers (simple implementation)
static std::string json_escape(const std::string& str) {
    std::string result;
    for (char c : str) {
        switch (c) {
            case '"': result += "\\\""; break;
            case '\\': result += "\\\\"; break;
            case '\n': result += "\\n"; break;
            case '\r': result += "\\r"; break;
            case '\t': result += "\\t"; break;
            default: result += c;
        }
    }
    return result;
}

static std::string extract_json_string(const std::string& json, const std::string& key) {
    std::string search = "\"" + key + "\":\"";
    size_t start = json.find(search);
    if (start == std::string::npos) return "";

    start += search.length();
    size_t end = json.find("\"", start);
    if (end == std::string::npos) return "";

    return json.substr(start, end - start);
}

static bool extract_json_array(const std::string& json, const std::string& key,
                               std::vector<std::string>& result) {
    std::string search = "\"" + key + "\":[";
    size_t start = json.find(search);
    if (start == std::string::npos) return false;

    start += search.length();
    size_t end = json.find("]", start);
    if (end == std::string::npos) return false;

    std::string array_content = json.substr(start, end - start);

    // Simple array parsing (assumes string elements)
    size_t pos = 0;
    while (pos < array_content.length()) {
        size_t quote_start = array_content.find("\"", pos);
        if (quote_start == std::string::npos) break;

        size_t quote_end = array_content.find("\"", quote_start + 1);
        if (quote_end == std::string::npos) break;

        result.push_back(array_content.substr(quote_start + 1, quote_end - quote_start - 1));
        pos = quote_end + 1;
    }

    return !result.empty();
}

StratumClient::StratumClient(const std::string& pool_url, const std::string& wallet,
                             const std::string& worker_name)
    : pool_url_(pool_url),
      wallet_(wallet),
      worker_name_(worker_name),
      socket_fd_(-1),
      next_id_(1)
{
    // Parse pool URL (format: stratum+tcp://hostname:port)
    parse_pool_url();
}

StratumClient::~StratumClient() {
    disconnect();
}

void StratumClient::parse_pool_url() {
    // Remove protocol prefix
    std::string url = pool_url_;
    size_t proto_end = url.find("://");
    if (proto_end != std::string::npos) {
        url = url.substr(proto_end + 3);
    }

    // Split host:port
    size_t colon_pos = url.find(':');
    if (colon_pos != std::string::npos) {
        pool_host_ = url.substr(0, colon_pos);
        pool_port_ = std::stoi(url.substr(colon_pos + 1));
    } else {
        pool_host_ = url;
        pool_port_ = 3333;  // Default Stratum port
    }
}

bool StratumClient::connect() {
    std::lock_guard<std::mutex> lock(socket_mutex_);

    // Resolve hostname
    struct hostent* he = gethostbyname(pool_host_.c_str());
    if (!he) {
        std::cerr << "Failed to resolve pool hostname: " << pool_host_ << std::endl;
        return false;
    }

    // Create socket
    socket_fd_ = socket(AF_INET, SOCK_STREAM, 0);
    if (socket_fd_ < 0) {
        std::cerr << "Failed to create socket" << std::endl;
        return false;
    }

    // Set socket timeout
    struct timeval tv;
    tv.tv_sec = 30;
    tv.tv_usec = 0;
    setsockopt(socket_fd_, SOL_SOCKET, SO_RCVTIMEO, &tv, sizeof(tv));
    setsockopt(socket_fd_, SOL_SOCKET, SO_SNDTIMEO, &tv, sizeof(tv));

    // Connect
    struct sockaddr_in server_addr;
    memset(&server_addr, 0, sizeof(server_addr));
    server_addr.sin_family = AF_INET;
    server_addr.sin_port = htons(pool_port_);
    memcpy(&server_addr.sin_addr, he->h_addr_list[0], he->h_length);

    if (::connect(socket_fd_, (struct sockaddr*)&server_addr, sizeof(server_addr)) < 0) {
        std::cerr << "Failed to connect to pool: " << pool_host_ << ":" << pool_port_ << std::endl;
        close(socket_fd_);
        socket_fd_ = -1;
        return false;
    }

    std::cout << "Connected to pool: " << pool_host_ << ":" << pool_port_ << std::endl;
    connected_.store(true);

    // Start receiver thread
    running_.store(true);
    receiver_thread_ = std::thread(&StratumClient::receive_thread, this);

    return true;
}

void StratumClient::disconnect() {
    running_.store(false);

    if (receiver_thread_.joinable()) {
        receiver_thread_.join();
    }

    std::lock_guard<std::mutex> lock(socket_mutex_);
    if (socket_fd_ >= 0) {
        close(socket_fd_);
        socket_fd_ = -1;
    }

    connected_.store(false);
    authorized_.store(false);
}

bool StratumClient::subscribe() {
    // mining.subscribe request
    std::ostringstream request;
    request << "{\"id\":" << next_id_++ << ","
            << "\"method\":\"mining.subscribe\","
            << "\"params\":[\"MineHub/1.0\"]}\n";

    std::string response = send_request(request.str());
    if (response.empty()) {
        return false;
    }

    // Parse subscription details
    subscribed_.store(response.find("\"result\"") != std::string::npos);

    if (subscribed_.load()) {
        std::cout << "Successfully subscribed to pool" << std::endl;
    }

    return subscribed_.load();
}

bool StratumClient::authorize() {
    if (!subscribed_.load()) {
        std::cerr << "Must subscribe before authorizing" << std::endl;
        return false;
    }

    // mining.authorize request
    std::string full_worker = wallet_;
    if (!worker_name_.empty()) {
        full_worker += "." + worker_name_;
    }

    std::ostringstream request;
    request << "{\"id\":" << next_id_++ << ","
            << "\"method\":\"mining.authorize\","
            << "\"params\":[\"" << json_escape(full_worker) << "\",\"\"]}\n";

    std::string response = send_request(request.str());
    if (response.empty()) {
        return false;
    }

    // Check if authorized
    authorized_.store(response.find("\"result\":true") != std::string::npos);

    if (authorized_.load()) {
        std::cout << "Successfully authorized worker: " << full_worker << std::endl;
    } else {
        std::cerr << "Authorization failed" << std::endl;
    }

    return authorized_.load();
}

StratumJob StratumClient::get_current_job() const {
    std::lock_guard<std::mutex> lock(job_mutex_);
    return current_job_;
}

bool StratumClient::submit_share(const std::string& job_id, uint64_t nonce,
                                 const std::string& ntime, const std::string& extra_nonce2) {
    if (!authorized_.load()) {
        std::cerr << "Not authorized, cannot submit share" << std::endl;
        return false;
    }

    // mining.submit request
    std::string full_worker = wallet_;
    if (!worker_name_.empty()) {
        full_worker += "." + worker_name_;
    }

    // Convert nonce to hex string
    char nonce_hex[17];
    snprintf(nonce_hex, sizeof(nonce_hex), "%016lx", nonce);

    std::ostringstream request;
    request << "{\"id\":" << next_id_++ << ","
            << "\"method\":\"mining.submit\","
            << "\"params\":[\""
            << json_escape(full_worker) << "\",\""
            << json_escape(job_id) << "\",\""
            << json_escape(extra_nonce2) << "\",\""
            << json_escape(ntime) << "\",\""
            << nonce_hex << "\"]}\n";

    std::string response = send_request(request.str());
    if (response.empty()) {
        return false;
    }

    // Check if share was accepted
    bool accepted = response.find("\"result\":true") != std::string::npos;

    if (accepted) {
        stats_.shares_accepted++;
        std::cout << "Share accepted! Total: " << stats_.shares_accepted << std::endl;
    } else {
        stats_.shares_rejected++;
        std::cerr << "Share rejected! Total rejected: " << stats_.shares_rejected << std::endl;
    }

    return accepted;
}

PoolStats StratumClient::get_stats() const {
    return stats_;
}

void StratumClient::set_job_callback(JobCallback callback) {
    job_callback_ = callback;
}

void StratumClient::set_difficulty_callback(DifficultyCallback callback) {
    difficulty_callback_ = callback;
}

std::string StratumClient::send_request(const std::string& request) {
    std::lock_guard<std::mutex> lock(socket_mutex_);

    if (socket_fd_ < 0) {
        return "";
    }

    // Send request
    ssize_t sent = send(socket_fd_, request.c_str(), request.length(), 0);
    if (sent < 0) {
        std::cerr << "Failed to send request" << std::endl;
        return "";
    }

    // Wait for response with timeout
    struct pollfd pfd;
    pfd.fd = socket_fd_;
    pfd.events = POLLIN;

    int ret = poll(&pfd, 1, 5000);  // 5 second timeout
    if (ret <= 0) {
        std::cerr << "Timeout waiting for response" << std::endl;
        return "";
    }

    // Read response
    char buffer[4096];
    ssize_t received = recv(socket_fd_, buffer, sizeof(buffer) - 1, 0);
    if (received < 0) {
        std::cerr << "Failed to receive response" << std::endl;
        return "";
    }

    buffer[received] = '\0';
    return std::string(buffer);
}

void StratumClient::receive_thread() {
    char buffer[4096];

    while (running_.load()) {
        struct pollfd pfd;
        pfd.fd = socket_fd_;
        pfd.events = POLLIN;

        int ret = poll(&pfd, 1, 1000);  // 1 second timeout
        if (ret < 0) {
            break;
        } else if (ret == 0) {
            continue;  // Timeout, check running flag
        }

        std::lock_guard<std::mutex> lock(socket_mutex_);

        ssize_t received = recv(socket_fd_, buffer, sizeof(buffer) - 1, MSG_DONTWAIT);
        if (received <= 0) {
            if (received == 0) {
                std::cerr << "Pool closed connection" << std::endl;
            }
            break;
        }

        buffer[received] = '\0';
        handle_message(std::string(buffer));
    }

    connected_.store(false);
}

void StratumClient::handle_message(const std::string& message) {
    // Handle different Stratum messages

    // New job notification
    if (message.find("\"method\":\"mining.notify\"") != std::string::npos) {
        handle_mining_notify(message);
    }
    // Difficulty update
    else if (message.find("\"method\":\"mining.set_difficulty\"") != std::string::npos) {
        handle_set_difficulty(message);
    }
    // Response to our request
    else if (message.find("\"result\"") != std::string::npos) {
        // Already handled in send_request
    }
}

void StratumClient::handle_mining_notify(const std::string& message) {
    std::lock_guard<std::mutex> lock(job_mutex_);

    // Parse job parameters from mining.notify
    std::vector<std::string> params;
    if (!extract_json_array(message, "params", params)) {
        return;
    }

    if (params.size() < 8) {
        std::cerr << "Invalid mining.notify message" << std::endl;
        return;
    }

    // Update current job
    current_job_.job_id = params[0];
    current_job_.prev_hash = params[1];
    current_job_.coinbase1 = params[2];
    current_job_.coinbase2 = params[3];
    // params[4] is merkle branches array
    current_job_.version = params[5];
    current_job_.nbits = params[6];
    current_job_.ntime = params[7];
    current_job_.clean_jobs = (params.size() > 8 && params[8] == "true");

    std::cout << "New job received: " << current_job_.job_id << std::endl;

    // Notify callback
    if (job_callback_) {
        job_callback_(current_job_);
    }
}

void StratumClient::handle_set_difficulty(const std::string& message) {
    // Extract difficulty from params
    std::vector<std::string> params;
    if (!extract_json_array(message, "params", params)) {
        return;
    }

    if (params.empty()) {
        return;
    }

    try {
        double new_difficulty = std::stod(params[0]);
        stats_.current_difficulty = new_difficulty;

        std::cout << "Difficulty updated: " << new_difficulty << std::endl;

        // Notify callback
        if (difficulty_callback_) {
            difficulty_callback_(new_difficulty);
        }
    } catch (const std::exception& e) {
        std::cerr << "Failed to parse difficulty: " << e.what() << std::endl;
    }
}

} // namespace minehub
