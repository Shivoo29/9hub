/*
 * MineHub Core - CLI Management Tool
 *
 * Command-line interface for managing MineHub daemon.
 *
 * Copyright (C) 2025 MineHub
 */

#include <iostream>
#include <string>
#include <vector>
#include <cstring>
#include <sys/socket.h>
#include <sys/un.h>
#include <unistd.h>
#include <getopt.h>

#define MINEHUB_SOCKET_PATH "/var/run/minehub.sock"
#define VERSION "1.0.0"

void print_usage(const char* program) {
    std::cout << "MineHub CLI - Management Tool v" << VERSION << "\n\n"
              << "Usage: " << program << " <command> [options]\n\n"
              << "Commands:\n"
              << "  status              Show daemon status and statistics\n"
              << "  start               Start mining\n"
              << "  stop                Stop mining\n"
              << "  restart             Restart mining\n"
              << "  stats               Show detailed statistics\n"
              << "  hw-status           Show hardware status\n"
              << "  lend-stats          Show lending statistics\n"
              << "  set-fan <percent>   Set fan speed (0-100)\n"
              << "  emergency-stop      Emergency stop all operations\n"
              << "  logs [--tail N]     Show daemon logs\n"
              << "  config              Show current configuration\n"
              << "  version             Show version information\n"
              << "  help                Show this help message\n\n"
              << "Options:\n"
              << "  -s, --socket PATH   Socket path (default: " << MINEHUB_SOCKET_PATH << ")\n"
              << "  -v, --verbose       Verbose output\n"
              << "  -h, --help          Show this help message\n\n"
              << "Examples:\n"
              << "  " << program << " status\n"
              << "  " << program << " start\n"
              << "  " << program << " set-fan 80\n"
              << "  " << program << " logs --tail 100\n"
              << std::endl;
}

std::string send_daemon_command(const std::string& command, const std::string& socket_path) {
    // Create UNIX socket
    int sock = socket(AF_UNIX, SOCK_STREAM, 0);
    if (sock < 0) {
        std::cerr << "Failed to create socket" << std::endl;
        return "";
    }

    // Connect to daemon
    struct sockaddr_un addr;
    memset(&addr, 0, sizeof(addr));
    addr.sun_family = AF_UNIX;
    strncpy(addr.sun_path, socket_path.c_str(), sizeof(addr.sun_path) - 1);

    if (connect(sock, (struct sockaddr*)&addr, sizeof(addr)) < 0) {
        std::cerr << "Failed to connect to daemon. Is minehub-daemon running?" << std::endl;
        close(sock);
        return "";
    }

    // Send command
    if (send(sock, command.c_str(), command.length(), 0) < 0) {
        std::cerr << "Failed to send command" << std::endl;
        close(sock);
        return "";
    }

    // Receive response
    char buffer[4096];
    ssize_t received = recv(sock, buffer, sizeof(buffer) - 1, 0);
    close(sock);

    if (received < 0) {
        std::cerr << "Failed to receive response" << std::endl;
        return "";
    }

    buffer[received] = '\0';
    return std::string(buffer);
}

void cmd_status(const std::string& socket_path) {
    std::string response = send_daemon_command("STATUS", socket_path);

    if (response.empty()) {
        return;
    }

    std::cout << "=== MineHub Daemon Status ===\n" << response << std::endl;
}

void cmd_start(const std::string& socket_path) {
    std::string response = send_daemon_command("START", socket_path);

    if (response.empty()) {
        return;
    }

    std::cout << response << std::endl;
}

void cmd_stop(const std::string& socket_path) {
    std::string response = send_daemon_command("STOP", socket_path);

    if (response.empty()) {
        return;
    }

    std::cout << response << std::endl;
}

void cmd_restart(const std::string& socket_path) {
    std::cout << "Restarting mining..." << std::endl;
    cmd_stop(socket_path);
    sleep(2);
    cmd_start(socket_path);
}

void cmd_stats(const std::string& socket_path) {
    std::string response = send_daemon_command("STATS", socket_path);

    if (response.empty()) {
        return;
    }

    std::cout << "=== Mining Statistics ===\n" << response << std::endl;
}

void cmd_hw_status(const std::string& socket_path) {
    std::string response = send_daemon_command("HW_STATUS", socket_path);

    if (response.empty()) {
        return;
    }

    std::cout << "=== Hardware Status ===\n" << response << std::endl;
}

void cmd_lend_stats(const std::string& socket_path) {
    std::string response = send_daemon_command("LEND_STATS", socket_path);

    if (response.empty()) {
        return;
    }

    std::cout << "=== Lending Statistics ===\n" << response << std::endl;
}

void cmd_set_fan(const std::string& socket_path, int percent) {
    if (percent < 0 || percent > 100) {
        std::cerr << "Error: Fan speed must be between 0 and 100" << std::endl;
        return;
    }

    std::string command = "SET_FAN " + std::to_string(percent);
    std::string response = send_daemon_command(command, socket_path);

    if (response.empty()) {
        return;
    }

    std::cout << response << std::endl;
}

void cmd_emergency_stop(const std::string& socket_path) {
    std::cout << "!!! EMERGENCY STOP - Halting all operations !!!" << std::endl;

    std::string response = send_daemon_command("EMERGENCY_STOP", socket_path);

    if (response.empty()) {
        return;
    }

    std::cout << response << std::endl;
}

void cmd_logs(const std::string& socket_path, int tail_lines) {
    std::string command = "LOGS";
    if (tail_lines > 0) {
        command += " " + std::to_string(tail_lines);
    }

    std::string response = send_daemon_command(command, socket_path);

    if (response.empty()) {
        return;
    }

    std::cout << response << std::endl;
}

void cmd_config(const std::string& socket_path) {
    std::string response = send_daemon_command("CONFIG", socket_path);

    if (response.empty()) {
        return;
    }

    std::cout << "=== Current Configuration ===\n" << response << std::endl;
}

void cmd_version() {
    std::cout << "MineHub Core v" << VERSION << "\n"
              << "Copyright (C) 2025 MineHub\n"
              << "License: GPL v2 (kernel module), MIT (userspace)\n"
              << std::endl;
}

int main(int argc, char* argv[]) {
    if (argc < 2) {
        print_usage(argv[0]);
        return 1;
    }

    std::string socket_path = MINEHUB_SOCKET_PATH;
    bool verbose = false;

    // Parse global options
    static struct option long_options[] = {
        {"socket",  required_argument, 0, 's'},
        {"verbose", no_argument,       0, 'v'},
        {"help",    no_argument,       0, 'h'},
        {0, 0, 0, 0}
    };

    int opt;
    int option_index = 0;
    while ((opt = getopt_long(argc, argv, "s:vh", long_options, &option_index)) != -1) {
        switch (opt) {
            case 's':
                socket_path = optarg;
                break;
            case 'v':
                verbose = true;
                break;
            case 'h':
                print_usage(argv[0]);
                return 0;
            default:
                print_usage(argv[0]);
                return 1;
        }
    }

    // Get command
    if (optind >= argc) {
        std::cerr << "Error: No command specified\n" << std::endl;
        print_usage(argv[0]);
        return 1;
    }

    std::string command = argv[optind];

    // Execute command
    if (command == "status") {
        cmd_status(socket_path);
    }
    else if (command == "start") {
        cmd_start(socket_path);
    }
    else if (command == "stop") {
        cmd_stop(socket_path);
    }
    else if (command == "restart") {
        cmd_restart(socket_path);
    }
    else if (command == "stats") {
        cmd_stats(socket_path);
    }
    else if (command == "hw-status") {
        cmd_hw_status(socket_path);
    }
    else if (command == "lend-stats") {
        cmd_lend_stats(socket_path);
    }
    else if (command == "set-fan") {
        if (optind + 1 >= argc) {
            std::cerr << "Error: set-fan requires a percentage argument" << std::endl;
            return 1;
        }
        int percent = std::stoi(argv[optind + 1]);
        cmd_set_fan(socket_path, percent);
    }
    else if (command == "emergency-stop") {
        cmd_emergency_stop(socket_path);
    }
    else if (command == "logs") {
        int tail_lines = 0;
        if (optind + 1 < argc && strcmp(argv[optind + 1], "--tail") == 0) {
            if (optind + 2 < argc) {
                tail_lines = std::stoi(argv[optind + 2]);
            }
        }
        cmd_logs(socket_path, tail_lines);
    }
    else if (command == "config") {
        cmd_config(socket_path);
    }
    else if (command == "version") {
        cmd_version();
    }
    else if (command == "help") {
        print_usage(argv[0]);
    }
    else {
        std::cerr << "Error: Unknown command '" << command << "'\n" << std::endl;
        print_usage(argv[0]);
        return 1;
    }

    return 0;
}
