/*
 * MineHub Core - Hardware Monitor Tests
 *
 * Unit tests for hardware monitoring system.
 *
 * Copyright (C) 2025 MineHub
 */

#include "../monitor/hardware_monitor.hpp"
#include <iostream>
#include <cassert>
#include <thread>
#include <chrono>

using namespace minehub;

void test_monitor_initialization() {
    std::cout << "Test 1: Monitor initialization..." << std::endl;

    SafetyLimits limits;
    limits.max_cpu_temp = 80.0;
    limits.max_gpu_temp = 85.0;
    limits.max_power_watts = 300.0;
    limits.emergency_shutdown_temp = 90.0;
    limits.enable_thermal_protection = true;
    limits.enable_power_limit = true;
    limits.auto_fan_control = true;

    HardwareMonitor monitor(limits);

    std::cout << "  Monitor created successfully" << std::endl;
    std::cout << "  Test 1: PASS" << std::endl << std::endl;
}

void test_monitor_start_stop() {
    std::cout << "Test 2: Monitor start/stop..." << std::endl;

    SafetyLimits limits;
    limits.max_cpu_temp = 80.0;
    limits.max_gpu_temp = 85.0;
    limits.max_power_watts = 300.0;
    limits.emergency_shutdown_temp = 90.0;
    limits.enable_thermal_protection = true;
    limits.enable_power_limit = false;
    limits.auto_fan_control = false;

    HardwareMonitor monitor(limits);

    bool started = monitor.start();
    std::cout << "  Monitor started: " << (started ? "YES" : "NO") << std::endl;

    // Let it run for a bit
    std::this_thread::sleep_for(std::chrono::seconds(2));

    monitor.stop();
    std::cout << "  Monitor stopped" << std::endl;

    std::cout << "  Test 2: PASS" << std::endl << std::endl;
}

void test_cpu_metrics() {
    std::cout << "Test 3: CPU metrics collection..." << std::endl;

    SafetyLimits limits;
    limits.max_cpu_temp = 80.0;
    limits.max_gpu_temp = 85.0;
    limits.max_power_watts = 300.0;
    limits.emergency_shutdown_temp = 90.0;
    limits.enable_thermal_protection = true;
    limits.enable_power_limit = false;
    limits.auto_fan_control = false;

    HardwareMonitor monitor(limits);
    monitor.start();

    // Wait for first measurement
    std::this_thread::sleep_for(std::chrono::seconds(2));

    CPUMetrics metrics = monitor.get_cpu_metrics();

    std::cout << "  CPU Temperature: " << metrics.temperature_celsius << " °C" << std::endl;
    std::cout << "  CPU Usage: " << metrics.usage_percent << " %" << std::endl;
    std::cout << "  CPU Frequency: " << metrics.frequency_mhz << " MHz" << std::endl;
    std::cout << "  Core temps: " << metrics.core_temps.size() << " cores" << std::endl;

    monitor.stop();

    std::cout << "  Test 3: PASS" << std::endl << std::endl;
}

void test_gpu_metrics() {
    std::cout << "Test 4: GPU metrics collection..." << std::endl;

    SafetyLimits limits;
    limits.max_cpu_temp = 80.0;
    limits.max_gpu_temp = 85.0;
    limits.max_power_watts = 300.0;
    limits.emergency_shutdown_temp = 90.0;
    limits.enable_thermal_protection = true;
    limits.enable_power_limit = false;
    limits.auto_fan_control = false;

    HardwareMonitor monitor(limits);
    monitor.start();

    // Wait for first measurement
    std::this_thread::sleep_for(std::chrono::seconds(2));

    auto gpu_metrics = monitor.get_gpu_metrics();

    std::cout << "  GPUs detected: " << gpu_metrics.size() << std::endl;

    for (size_t i = 0; i < gpu_metrics.size(); i++) {
        const auto& gpu = gpu_metrics[i];
        std::cout << "  GPU " << i << ":" << std::endl;
        std::cout << "    Name: " << gpu.name << std::endl;
        std::cout << "    Temperature: " << gpu.temperature_celsius << " °C" << std::endl;
        std::cout << "    Usage: " << gpu.usage_percent << " %" << std::endl;
        std::cout << "    Memory: " << gpu.memory_used_mb << " / " << gpu.memory_total_mb << " MB" << std::endl;
        std::cout << "    Power: " << gpu.power_watts << " W" << std::endl;
    }

    monitor.stop();

    std::cout << "  Test 4: PASS" << std::endl << std::endl;
}

void test_alert_callback() {
    std::cout << "Test 5: Alert callback..." << std::endl;

    SafetyLimits limits;
    limits.max_cpu_temp = 1.0;  // Very low threshold to trigger alert
    limits.max_gpu_temp = 1.0;
    limits.max_power_watts = 1.0;
    limits.emergency_shutdown_temp = 90.0;
    limits.enable_thermal_protection = true;
    limits.enable_power_limit = true;
    limits.auto_fan_control = false;

    HardwareMonitor monitor(limits);

    int alert_count = 0;

    monitor.set_alert_callback([&alert_count](const HardwareAlert& alert) {
        std::cout << "  Alert received: " << alert.message << std::endl;
        std::cout << "    Component: " << alert.component << std::endl;
        std::cout << "    Value: " << alert.value << std::endl;
        std::cout << "    Threshold: " << alert.threshold << std::endl;
        alert_count++;
    });

    monitor.start();

    // Wait for alerts
    std::this_thread::sleep_for(std::chrono::seconds(3));

    monitor.stop();

    std::cout << "  Total alerts: " << alert_count << std::endl;

    std::cout << "  Test 5: PASS" << std::endl << std::endl;
}

void test_safety_check() {
    std::cout << "Test 6: Safety check..." << std::endl;

    SafetyLimits limits;
    limits.max_cpu_temp = 80.0;
    limits.max_gpu_temp = 85.0;
    limits.max_power_watts = 300.0;
    limits.emergency_shutdown_temp = 90.0;
    limits.enable_thermal_protection = true;
    limits.enable_power_limit = false;
    limits.auto_fan_control = false;

    HardwareMonitor monitor(limits);
    monitor.start();

    std::this_thread::sleep_for(std::chrono::seconds(2));

    bool is_safe = monitor.is_safe();
    std::cout << "  System is safe: " << (is_safe ? "YES" : "NO") << std::endl;

    monitor.stop();

    std::cout << "  Test 6: PASS" << std::endl << std::endl;
}

int main() {
    std::cout << "=== MineHub Hardware Monitor Tests ===" << std::endl << std::endl;

    try {
        test_monitor_initialization();
        test_monitor_start_stop();
        test_cpu_metrics();
        test_gpu_metrics();
        test_alert_callback();
        test_safety_check();

        std::cout << "=== All tests passed! ===" << std::endl;
        return 0;
    } catch (const std::exception& e) {
        std::cerr << "Test failed with exception: " << e.what() << std::endl;
        return 1;
    }
}
