/*
 * MineHub Core - Hardware Monitor Implementation
 *
 * Real-time hardware monitoring using lm-sensors (CPU) and NVML (NVIDIA GPU).
 *
 * Copyright (C) 2025 MineHub
 */

#include "hardware_monitor.hpp"
#include <fstream>
#include <sstream>
#include <cmath>
#include <unistd.h>

// lm-sensors
#include <sensors/sensors.h>

// NVML for NVIDIA GPUs
#ifdef ENABLE_CUDA
#include <nvml.h>
#endif

namespace minehub {

HardwareMonitor::HardwareMonitor(const SafetyLimits& limits)
    : limits_(limits)
{
    start_time_ = std::chrono::steady_clock::now();
}

HardwareMonitor::~HardwareMonitor()
{
    stop();
}

bool HardwareMonitor::start()
{
    if (running_.load()) {
        return false;
    }

    // Initialize lm-sensors
    if (sensors_init(nullptr) != 0) {
        fprintf(stderr, "Failed to initialize lm-sensors\n");
        return false;
    }

#ifdef ENABLE_CUDA
    // Initialize NVML
    nvmlReturn_t result = nvmlInit();
    if (result != NVML_SUCCESS) {
        fprintf(stderr, "Failed to initialize NVML: %s\n", nvmlErrorString(result));
        // Continue anyway, GPU monitoring will be unavailable
    }
#endif

    running_.store(true);
    monitor_thread_ = std::thread(&HardwareMonitor::monitor_thread, this);

    return true;
}

void HardwareMonitor::stop()
{
    if (!running_.load()) {
        return;
    }

    running_.store(false);

    if (monitor_thread_.joinable()) {
        monitor_thread_.join();
    }

    // Cleanup lm-sensors
    sensors_cleanup();

#ifdef ENABLE_CUDA
    // Cleanup NVML
    nvmlShutdown();
#endif
}

void HardwareMonitor::monitor_thread()
{
    while (running_.load()) {
        // Read CPU temperature
        cpu_metrics_.temperature_celsius = read_cpu_temperature();

        // Read CPU usage from /proc/stat
        cpu_metrics_.usage_percent = read_cpu_usage();

        // Read CPU frequency
        cpu_metrics_.frequency_mhz = read_cpu_frequency();

        // Read GPU metrics
        gpu_metrics_ = read_gpu_metrics();

        // Read system metrics
        system_metrics_.power_total_watts = read_power_consumption();
        system_metrics_.ram_used_mb = read_memory_usage();

        // Check safety limits
        check_safety_limits();

        // Sleep for 1 second
        std::this_thread::sleep_for(std::chrono::seconds(1));
    }
}

double HardwareMonitor::read_cpu_temperature()
{
    double max_temp = 0.0;

    const sensors_chip_name* chip;
    int chip_nr = 0;

    while ((chip = sensors_get_detected_chips(nullptr, &chip_nr)) != nullptr) {
        const sensors_feature* feature;
        int feature_nr = 0;

        while ((feature = sensors_get_features(chip, &feature_nr)) != nullptr) {
            if (feature->type == SENSORS_FEATURE_TEMP) {
                const sensors_subfeature* subfeature =
                    sensors_get_subfeature(chip, feature, SENSORS_SUBFEATURE_TEMP_INPUT);

                if (subfeature) {
                    double value;
                    if (sensors_get_value(chip, subfeature->number, &value) == 0) {
                        if (value > max_temp) {
                            max_temp = value;
                        }
                    }
                }
            }
        }
    }

    return max_temp;
}

double HardwareMonitor::read_cpu_usage()
{
    static uint64_t prev_idle = 0, prev_total = 0;

    std::ifstream stat_file("/proc/stat");
    if (!stat_file) {
        return 0.0;
    }

    std::string line;
    std::getline(stat_file, line);

    std::istringstream iss(line);
    std::string cpu;
    uint64_t user, nice, system, idle, iowait, irq, softirq;

    iss >> cpu >> user >> nice >> system >> idle >> iowait >> irq >> softirq;

    uint64_t idle_time = idle + iowait;
    uint64_t total_time = user + nice + system + idle + iowait + irq + softirq;

    uint64_t idle_delta = idle_time - prev_idle;
    uint64_t total_delta = total_time - prev_total;

    prev_idle = idle_time;
    prev_total = total_time;

    if (total_delta == 0) {
        return 0.0;
    }

    return 100.0 * (1.0 - (double)idle_delta / (double)total_delta);
}

double HardwareMonitor::read_cpu_frequency()
{
    // Read from /proc/cpuinfo
    std::ifstream cpuinfo("/proc/cpuinfo");
    if (!cpuinfo) {
        return 0.0;
    }

    std::string line;
    while (std::getline(cpuinfo, line)) {
        if (line.find("cpu MHz") != std::string::npos) {
            size_t pos = line.find(':');
            if (pos != std::string::npos) {
                return std::stod(line.substr(pos + 1));
            }
        }
    }

    return 0.0;
}

std::vector<GPUMetrics> HardwareMonitor::read_gpu_metrics()
{
    std::vector<GPUMetrics> metrics;

#ifdef ENABLE_CUDA
    unsigned int device_count;
    nvmlReturn_t result = nvmlDeviceGetCount(&device_count);

    if (result != NVML_SUCCESS) {
        return metrics;
    }

    for (unsigned int i = 0; i < device_count; i++) {
        nvmlDevice_t device;
        result = nvmlDeviceGetHandleByIndex(i, &device);

        if (result != NVML_SUCCESS) {
            continue;
        }

        GPUMetrics gpu;
        gpu.device_id = i;

        // Get name
        char name[NVML_DEVICE_NAME_BUFFER_SIZE];
        nvmlDeviceGetName(device, name, NVML_DEVICE_NAME_BUFFER_SIZE);
        gpu.name = name;

        // Get temperature
        unsigned int temp;
        result = nvmlDeviceGetTemperature(device, NVML_TEMPERATURE_GPU, &temp);
        if (result == NVML_SUCCESS) {
            gpu.temperature_celsius = temp;
        }

        // Get utilization
        nvmlUtilization_t utilization;
        result = nvmlDeviceGetUtilizationRates(device, &utilization);
        if (result == NVML_SUCCESS) {
            gpu.usage_percent = utilization.gpu;
        }

        // Get memory info
        nvmlMemory_t memory;
        result = nvmlDeviceGetMemoryInfo(device, &memory);
        if (result == NVML_SUCCESS) {
            gpu.memory_used_mb = memory.used / (1024.0 * 1024.0);
            gpu.memory_total_mb = memory.total / (1024.0 * 1024.0);
        }

        // Get power
        unsigned int power;
        result = nvmlDeviceGetPowerUsage(device, &power);
        if (result == NVML_SUCCESS) {
            gpu.power_watts = power / 1000.0; // mW to W
        }

        // Get clock speed
        unsigned int clock;
        result = nvmlDeviceGetClockInfo(device, NVML_CLOCK_GRAPHICS, &clock);
        if (result == NVML_SUCCESS) {
            gpu.frequency_mhz = clock;
        }

        metrics.push_back(gpu);
    }
#endif

    return metrics;
}

double HardwareMonitor::read_power_consumption()
{
    // Try to read from RAPL (Running Average Power Limit)
    double total_power = 0.0;

    // Intel RAPL
    std::ifstream rapl_file("/sys/class/powercap/intel-rapl/intel-rapl:0/energy_uj");
    if (rapl_file) {
        static uint64_t prev_energy = 0;
        static auto prev_time = std::chrono::steady_clock::now();

        uint64_t energy;
        rapl_file >> energy;

        auto now = std::chrono::steady_clock::now();
        double elapsed = std::chrono::duration<double>(now - prev_time).count();

        if (elapsed > 0 && prev_energy > 0) {
            double energy_j = (energy - prev_energy) / 1000000.0;
            total_power = energy_j / elapsed;
        }

        prev_energy = energy;
        prev_time = now;
    }

    // Add GPU power
    for (const auto& gpu : gpu_metrics_) {
        total_power += gpu.power_watts;
    }

    return total_power;
}

double HardwareMonitor::read_memory_usage()
{
    std::ifstream meminfo("/proc/meminfo");
    if (!meminfo) {
        return 0.0;
    }

    uint64_t total = 0, available = 0;
    std::string line;

    while (std::getline(meminfo, line)) {
        if (line.find("MemTotal:") != std::string::npos) {
            std::istringstream iss(line);
            std::string label;
            iss >> label >> total;
        } else if (line.find("MemAvailable:") != std::string::npos) {
            std::istringstream iss(line);
            std::string label;
            iss >> label >> available;
        }
    }

    if (total == 0) {
        return 0.0;
    }

    system_metrics_.ram_total_mb = total / 1024.0;
    return (total - available) / 1024.0;
}

void HardwareMonitor::check_safety_limits()
{
    std::lock_guard<std::mutex> lock(alerts_mutex_);
    alerts_.clear();

    if (!limits_.enable_thermal_protection) {
        return;
    }

    // Check CPU temperature
    if (cpu_metrics_.temperature_celsius >= limits_.emergency_shutdown_temp) {
        trigger_alert(AlertLevel::EMERGENCY, "CPU",
                     "Emergency shutdown temperature reached!",
                     cpu_metrics_.temperature_celsius,
                     limits_.emergency_shutdown_temp);
        emergency_shutdown("CPU temperature critical");
    } else if (cpu_metrics_.temperature_celsius >= limits_.max_cpu_temp) {
        trigger_alert(AlertLevel::CRITICAL, "CPU",
                     "CPU temperature exceeds safe limit",
                     cpu_metrics_.temperature_celsius,
                     limits_.max_cpu_temp);
    } else if (cpu_metrics_.temperature_celsius >= limits_.max_cpu_temp * 0.9) {
        trigger_alert(AlertLevel::WARNING, "CPU",
                     "CPU temperature approaching limit",
                     cpu_metrics_.temperature_celsius,
                     limits_.max_cpu_temp);
    }

    // Check GPU temperatures
    for (size_t i = 0; i < gpu_metrics_.size(); i++) {
        const auto& gpu = gpu_metrics_[i];

        std::string component = "GPU" + std::to_string(i);

        if (gpu.temperature_celsius >= limits_.emergency_shutdown_temp) {
            trigger_alert(AlertLevel::EMERGENCY, component,
                         "Emergency shutdown temperature reached!",
                         gpu.temperature_celsius,
                         limits_.emergency_shutdown_temp);
            emergency_shutdown("GPU temperature critical");
        } else if (gpu.temperature_celsius >= limits_.max_gpu_temp) {
            trigger_alert(AlertLevel::CRITICAL, component,
                         "GPU temperature exceeds safe limit",
                         gpu.temperature_celsius,
                         limits_.max_gpu_temp);
        } else if (gpu.temperature_celsius >= limits_.max_gpu_temp * 0.9) {
            trigger_alert(AlertLevel::WARNING, component,
                         "GPU temperature approaching limit",
                         gpu.temperature_celsius,
                         limits_.max_gpu_temp);
        }
    }

    // Check power consumption
    if (limits_.enable_power_limit && system_metrics_.power_total_watts > limits_.max_power_watts) {
        trigger_alert(AlertLevel::CRITICAL, "SYSTEM",
                     "Power consumption exceeds limit",
                     system_metrics_.power_total_watts,
                     limits_.max_power_watts);
    }
}

void HardwareMonitor::trigger_alert(AlertLevel level, const std::string& component,
                                   const std::string& message, double value, double threshold)
{
    HardwareAlert alert;
    alert.level = level;
    alert.component = component;
    alert.message = message;
    alert.value = value;
    alert.threshold = threshold;

    alerts_.push_back(alert);

    if (alert_callback_) {
        alert_callback_(alert);
    }

    // Log alert
    const char* level_str[] = {"NORMAL", "WARNING", "CRITICAL", "EMERGENCY"};
    fprintf(stderr, "[%s] %s: %s (%.1f°C / %.1f°C)\n",
            level_str[(int)level], component.c_str(), message.c_str(), value, threshold);
}

void HardwareMonitor::emergency_shutdown(const std::string& reason)
{
    fprintf(stderr, "EMERGENCY SHUTDOWN: %s\n", reason.c_str());

    if (shutdown_callback_) {
        shutdown_callback_(reason);
    }

    // Force stop mining (implementation would signal the mining daemon)
    // For now, just log
    running_.store(false);
}

CPUMetrics HardwareMonitor::get_cpu_metrics() const
{
    return cpu_metrics_;
}

std::vector<GPUMetrics> HardwareMonitor::get_gpu_metrics() const
{
    return gpu_metrics_;
}

SystemMetrics HardwareMonitor::get_system_metrics() const
{
    return system_metrics_;
}

std::vector<HardwareAlert> HardwareMonitor::get_active_alerts() const
{
    std::lock_guard<std::mutex> lock(alerts_mutex_);
    return alerts_;
}

void HardwareMonitor::set_alert_callback(AlertCallback callback)
{
    alert_callback_ = callback;
}

void HardwareMonitor::set_shutdown_callback(ShutdownCallback callback)
{
    shutdown_callback_ = callback;
}

bool HardwareMonitor::set_fan_speed(int percent)
{
    // Fan control implementation would go here
    // This is GPU-specific and requires vendor APIs
    return false;
}

bool HardwareMonitor::is_safe() const
{
    std::lock_guard<std::mutex> lock(alerts_mutex_);

    for (const auto& alert : alerts_) {
        if (alert.level == AlertLevel::CRITICAL || alert.level == AlertLevel::EMERGENCY) {
            return false;
        }
    }

    return true;
}

uint64_t HardwareMonitor::get_uptime_seconds() const
{
    auto now = std::chrono::steady_clock::now();
    return std::chrono::duration_cast<std::chrono::seconds>(now - start_time_).count();
}

} // namespace minehub
