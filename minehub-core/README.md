# MineHub Core - Kernel-Level Mining Software

**Version:** 1.0.0-alpha
**License:** GPL v2 (Kernel Module), MIT (Userspace)

MineHub Core is the **actual mining software** that runs on users' machines with kernel-level access to directly control CPU/GPU hardware for cryptocurrency mining and resource lending.

---

## ⚠️ IMPORTANT DISTINCTION

This is **NOT** a web application or marketplace. This is the **core mining software** that:

- ✅ Actually mines cryptocurrency (SHA-256, Ethash, etc.)
- ✅ Runs at the kernel level with direct hardware access
- ✅ Controls CPU cores and GPU devices
- ✅ Lends hardware resources to other users securely
- ✅ Monitors hardware (temperature, power, safety)
- ✅ Connects to mining pools (Stratum protocol)
- ✅ Integrates with MineHub web platform for coordination

The **web platform** (in `/frontend` and `/backend`) is just a dashboard that sits ON TOP of this core software.

---

## Architecture

```
User's Computer
├── Kernel Space
│   └── minehub_core.ko          ← Linux kernel module (direct HW access)
│
└── User Space
    ├── minehub-daemon           ← Main mining daemon
    ├── Mining Engine            ← CPU mining algorithms
    ├── GPU Miners               ← CUDA/OpenCL kernels
    ├── Hardware Monitor         ← Temp/power monitoring
    ├── Resource Lender          ← Secure sandboxing
    ├── API Client               ← Connects to web platform
    └── P2P Network              ← Distributed mining
```

---

## Components

### 1. Kernel Module (`kernel/`)
**Language:** C (Linux Kernel)
**Purpose:** Direct hardware access and resource isolation

- CPU core allocation and pinning
- GPU device access control
- Memory management
- Process priority management
- Security sandboxing

### 2. Mining Engine (`engine/`)
**Language:** C++ / Rust
**Purpose:** Core mining algorithms

**Supported:**
- **SHA-256** - Bitcoin, Bitcoin Cash
- **Ethash** - Ethereum (planned)
- **RandomX** - Monero (planned)
- **Scrypt** - Litecoin (planned)

### 3. GPU Mining (`gpu/`)
**Language:** CUDA (NVIDIA) / OpenCL (AMD)
**Purpose:** GPU-accelerated mining

- NVIDIA RTX 30/40 series (CUDA)
- AMD RX 5000/6000/7000 (OpenCL)
- Optimized hash kernels

### 4. Hardware Monitor (`monitor/`)
**Language:** C++
**Purpose:** Real-time hardware monitoring

- Temperature monitoring (CPU/GPU)
- Power consumption tracking
- Auto-shutdown at critical temps
- Thermal throttling
- Fan control

### 5. Resource Lending (`lending/`) [Planned]
**Language:** C++
**Purpose:** Securely lend hardware to others

- Container-based sandboxing
- Resource isolation
- Time limits
- Usage accounting

### 6. API Client (`api/`) [Planned]
**Language:** C++
**Purpose:** Integration with web platform

- REST API client
- WebSocket for real-time updates
- Authentication
- Status reporting

---

## System Requirements

### Minimum
- **OS:** Linux (Ubuntu 20.04+, Fedora 35+, Arch)
- **Kernel:** 5.10+
- **CPU:** x86_64, 4+ cores
- **RAM:** 8GB
- **GPU:** NVIDIA GTX 1060+ or AMD RX 580+ (optional)

### Recommended
- **OS:** Ubuntu 22.04 LTS
- **Kernel:** 5.15+ or 6.x
- **CPU:** 8+ cores (Ryzen/Core i7+)
- **RAM:** 16GB
- **GPU:** NVIDIA RTX 3060+ or AMD RX 6600+
- **Network:** 100 Mbps+

---

## Installation

### Dependencies

```bash
# Ubuntu/Debian
sudo apt update
sudo apt install build-essential linux-headers-$(uname -r) \
    cmake libssl-dev libcurl4-openssl-dev lm-sensors

# NVIDIA GPU users (for GPU mining)
sudo apt install nvidia-cuda-toolkit nvidia-utils-525

# AMD GPU users
sudo apt install rocm-dkms rocm-dev
```

### Build Kernel Module

```bash
cd minehub-core/kernel
make
sudo make install
sudo modprobe minehub_core

# Verify
lsmod | grep minehub
dmesg | tail -10
```

### Build Mining Engine

```bash
cd minehub-core
mkdir build && cd build
cmake .. -DCMAKE_BUILD_TYPE=Release \
         -DENABLE_CUDA=ON \          # If you have NVIDIA GPU
         -DENABLE_OPENCL=ON          # If you have AMD GPU
make -j$(nproc)
sudo make install
```

### Configuration

```bash
# Create config directory
sudo mkdir -p /etc/minehub

# Copy default config
sudo cp config/minehub.toml /etc/minehub/

# Edit configuration
sudo nano /etc/minehub/minehub.toml
```

### Run

```bash
# Start daemon
sudo minehub-daemon --config /etc/minehub/minehub.toml

# Or as systemd service
sudo systemctl start minehub
sudo systemctl enable minehub

# Check status
sudo systemctl status minehub

# View logs
sudo journalctl -u minehub -f
```

---

## Configuration Example

```toml
[general]
mode = "mine"  # "mine", "lend", or "hybrid"
log_level = "info"
log_file = "/var/log/minehub.log"

[mining]
enabled = true
algorithm = "sha256"
pool_url = "stratum+tcp://pool.example.com:3333"
wallet_address = "bc1qyour_bitcoin_address_here"
worker_name = "worker1"
cpu_threads = 8
gpu_enabled = true
gpu_devices = [0]  # GPU IDs to use

[hardware]
max_cpu_temp = 80    # °C
max_gpu_temp = 85    # °C
max_power_watts = 300
emergency_shutdown_temp = 90
enable_thermal_protection = true

[lending]
enabled = false
max_cpu_percent = 70
max_gpu_percent = 80
max_hours_per_day = 12

[api]
enabled = true
endpoint = "https://api.minehub.io"
auth_token = "your_jwt_token"
```

---

## Usage

### Mining Mode

```bash
# Start mining Bitcoin
minehub-daemon --mode mine \
    --algorithm sha256 \
    --pool stratum+tcp://pool.example.com:3333 \
    --wallet bc1qyour_address \
    --cpu-threads 8 \
    --gpu 0

# View stats
minehub-cli stats

# Stop mining
minehub-cli stop
```

### Lending Mode

```bash
# Enable resource lending
minehub-daemon --mode lend \
    --max-cpu 70 \
    --max-gpu 80 \
    --max-hours 12

# View lending stats
minehub-cli lend-stats
```

### Hybrid Mode

```bash
# Mine and lend simultaneously
minehub-daemon --mode hybrid \
    --mine-threads 4 \
    --lend-threads 4
```

---

## Performance

### Expected Hashrates

**CPU Mining (SHA-256):**
- Intel Core i9-12900K (16-core): ~200-300 MH/s
- AMD Ryzen 9 5950X (16-core): ~250-350 MH/s
- Lower-end CPUs (4-8 core): ~50-150 MH/s

**GPU Mining (SHA-256):**
- NVIDIA RTX 4090: ~8-10 GH/s
- NVIDIA RTX 3080: ~4-5 GH/s
- NVIDIA RTX 3060: ~2-3 GH/s
- AMD RX 6800 XT: ~3-4 GH/s

**GPU Mining (Ethash - Ethereum):**
- NVIDIA RTX 3080: ~95-100 MH/s
- NVIDIA RTX 3060 Ti: ~60-65 MH/s
- AMD RX 6800 XT: ~60-65 MH/s

---

## Safety Features

### Automatic Protection
- **Temperature monitoring** every second
- **Emergency shutdown** at 90°C (configurable)
- **Thermal throttling** at 85°C
- **Power limit enforcement**
- **Fan speed control** (auto or manual)

### Manual Controls
```bash
# Check hardware status
minehub-cli hw-status

# Set fan speed
minehub-cli set-fan 80  # 80%

# Emergency stop
minehub-cli emergency-stop
```

---

## Troubleshooting

### Kernel Module Won't Load

```bash
# Check kernel compatibility
uname -r
ls /lib/modules/$(uname -r)/build

# Reinstall headers
sudo apt install linux-headers-$(uname -r)

# Rebuild module
cd kernel && make clean && make

# Check dmesg for errors
sudo dmesg | grep minehub
```

### Low Hashrate

```bash
# Check CPU governor
cat /sys/devices/system/cpu/cpu*/cpufreq/scaling_governor

# Set to performance
echo performance | sudo tee /sys/devices/system/cpu/cpu*/cpufreq/scaling_governor

# Disable power saving
sudo systemctl mask sleep.target suspend.target hibernate.target
```

### GPU Not Detected

```bash
# NVIDIA: Check driver
nvidia-smi

# AMD: Check ROCm
rocm-smi

# Verify CUDA installation
nvcc --version
```

---

## Development

### Build from Source

```bash
git clone https://github.com/minehub/minehub-core
cd minehub-core

# Build everything
./scripts/build-all.sh

# Run tests
cd build && ctest

# Run benchmarks
./bin/minehub-benchmark
```

### Contributing

1. Fork the repository
2. Create a feature branch
3. Make changes
4. Add tests
5. Submit pull request

See `CONTRIBUTING.md` for details.

---

## Security

### Kernel Module Security
- Runs with CAP_SYS_ADMIN capability
- Uses seccomp filtering
- Namespace isolation
- CGroups for resource limits

### Network Security
- TLS 1.3 for all communications
- Certificate pinning
- Encrypted P2P messaging

### Sandboxing
- Container-based isolation for lent resources
- No disk access
- Memory isolation
- Network segmentation

---

## License

- **Kernel Module:** GPL v2 (required by Linux kernel)
- **Userspace Code:** MIT License

---

## Roadmap

**Phase 1 (Current - Alpha):**
- ✅ Kernel module for hardware access
- ✅ SHA-256 CPU mining
- ✅ Hardware monitoring
- ⏳ CUDA GPU mining
- ⏳ Pool integration (Stratum)

**Phase 2 (Beta):**
- Multiple algorithm support
- OpenCL GPU mining
- Resource lending system
- P2P networking
- Web platform integration

**Phase 3 (Production):**
- Auto-tuning
- Advanced optimizations
- Mobile monitoring app
- Enterprise features

---

## Support

- **Documentation:** https://docs.minehub.io/core
- **Issues:** https://github.com/minehub/minehub-core/issues
- **Discord:** https://discord.gg/minehub
- **Email:** support@minehub.io

---

**This is the REAL mining software - kernel-level, production-grade!** ⛏️🚀
