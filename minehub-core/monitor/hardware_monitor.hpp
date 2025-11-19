/*
 * MineHub Core - Hardware Monitor
 *
 * Real-time hardware monitoring and safety controls.
 *
 * Copyright (C) 2025 MineHub
 */

#ifndef HARDWARE_MONITOR_HPP
#define HARDWARE_MONITOR_HPP

#include <string>
#include <vector>
#include <atomic>
#include <thread>
#include <functional>

namespace minehub {

// Hardware metrics
struct CPUMetrics {
    double temperature_celsius;   // Average CPU temp
    double usage_percent;         // CPU utilization
    double frequency_mhz;         // Current frequency
    std::vector<double> core_temps;  // Per-core temps
};

struct GPUMetrics {
    int device_id;
    std::string name;
    double temperature_celsius;
    double usage_percent;
    double memory_used_mb;
    double memory_total_mb;
    double power_watts;
    double frequency_mhz;
};

struct SystemMetrics {
    double power_total_watts;
    double ram_used_mb;
    double ram_total_mb;
    int fan_rpm;  // Main fan speed
};

// Safety limits
struct SafetyLimits {
    double max_cpu_temp;          // °C
    double max_gpu_temp;          // °C
    double max_power_watts;
    double emergency_shutdown_temp;
    bool enable_thermal_protection;
    bool enable_power_limit;
    bool auto_fan_control;
};

// Alert levels
enum class AlertLevel {
    NORMAL,
    WARNING,
    CRITICAL,
    EMERGENCY
};

// Hardware alert
struct HardwareAlert {
    AlertLevel level;
    std::string message;
    std::string component;  // "CPU", "GPU0", "SYSTEM"
    double value;
    double threshold;
};

class HardwareMonitor {
public:
    HardwareMonitor(const SafetyLimits& limits);
    ~HardwareMonitor();

    // Start monitoring
    bool start();

    // Stop monitoring
    void stop();

    // Get current metrics
    CPUMetrics get_cpu_metrics() const;
    std::vector<GPUMetrics> get_gpu_metrics() const;
    SystemMetrics get_system_metrics() const;

    // Get current alerts
    std::vector<HardwareAlert> get_active_alerts() const;

    // Set alert callback
    using AlertCallback = std::function<void(const HardwareAlert&)>;
    void set_alert_callback(AlertCallback callback);

    // Set emergency shutdown callback
    using ShutdownCallback = std::function<void(const std::string&)>;
    void set_shutdown_callback(ShutdownCallback callback);

    // Manual fan control
    bool set_fan_speed(int percent);

    // Check if hardware is safe
    bool is_safe() const;

    // Get uptime
    uint64_t get_uptime_seconds() const;

private:
    // Monitoring thread
    void monitor_thread();

    // Read CPU temperature (lm-sensors)
    double read_cpu_temperature();

    // Read GPU temperature (NVML for NVIDIA, ROCm for AMD)
    std::vector<GPUMetrics> read_gpu_metrics();

    // Read power consumption
    double read_power_consumption();

    // Check safety limits
    void check_safety_limits();

    // Trigger alert
    void trigger_alert(AlertLevel level, const std::string& component,
                      const std::string& message, double value, double threshold);

    // Emergency shutdown
    void emergency_shutdown(const std::string& reason);

    SafetyLimits limits_;
    std::atomic<bool> running_{false};
    std::thread monitor_thread_;

    // Current metrics
    CPUMetrics cpu_metrics_;
    std::vector<GPUMetrics> gpu_metrics_;
    SystemMetrics system_metrics_;

    // Active alerts
    std::vector<HardwareAlert> alerts_;
    mutable std::mutex alerts_mutex_;

    // Callbacks
    AlertCallback alert_callback_;
    ShutdownCallback shutdown_callback_;

    std::chrono::steady_clock::time_point start_time_;
};

} // namespace minehub

#endif // HARDWARE_MONITOR_HPP
