# MineHub Core - System Architecture

**Version:** 1.0.0
**Type:** Kernel-level cryptocurrency mining and resource lending software

---

## Overview

MineHub Core is a low-level mining software that runs on users' machines with kernel-level access to directly control CPU/GPU hardware for:
1. **Mining cryptocurrencies** (Bitcoin, Ethereum, Monero, etc.)
2. **Lending hardware resources** to other community members
3. **Hardware monitoring** and safety controls
4. **P2P networking** for distributed mining
5. **Integration** with MineHub web platform

---

## System Components

### 1. Kernel Module (`kernel/`)
**Language:** C (Linux Kernel)
**Purpose:** Direct hardware access and resource isolation

**Features:**
- CPU core allocation and pinning
- GPU device access control
- Memory management and isolation
- Process priority management
- Hardware interrupt handling
- Security sandboxing
- Resource usage accounting

**Files:**
```
kernel/
├── minehub_core.c          # Main kernel module
├── minehub_core.h          # Header file
├── cpu_control.c           # CPU management
├── gpu_control.c           # GPU access
├── resource_manager.c      # Resource allocation
├── security.c              # Sandboxing and isolation
├── Makefile                # Build kernel module
└── README.md               # Kernel module docs
```

---

### 2. Mining Engine (`engine/`)
**Language:** C++ / Rust
**Purpose:** Core mining algorithms and pool integration

**Supported Algorithms:**
- **SHA-256** (Bitcoin, Bitcoin Cash)
- **Ethash** (Ethereum)
- **RandomX** (Monero)
- **Scrypt** (Litecoin)
- **Equihash** (Zcash)

**Features:**
- Multi-threaded CPU mining
- Mining pool protocol (Stratum)
- Work queue management
- Share submission
- Difficulty adjustment
- Nonce searching optimization

**Files:**
```
engine/
├── mining_engine.cpp       # Main engine
├── algorithms/
│   ├── sha256.cpp          # Bitcoin mining
│   ├── ethash.cpp          # Ethereum mining
│   ├── randomx.cpp         # Monero mining
│   ├── scrypt.cpp          # Litecoin mining
│   └── equihash.cpp        # Zcash mining
├── pool/
│   ├── stratum.cpp         # Stratum protocol
│   ├── connection.cpp      # Pool connection
│   └── share_manager.cpp   # Share submission
├── work_queue.cpp          # Work management
└── CMakeLists.txt          # Build config
```

---

### 3. GPU Mining (`gpu/`)
**Language:** CUDA (NVIDIA) / OpenCL (AMD/Universal)
**Purpose:** GPU-accelerated mining

**CUDA Support (NVIDIA):**
- RTX 30/40 series optimization
- GTX 10/16/20 series support
- Tensor core utilization (where applicable)
- Memory bandwidth optimization

**OpenCL Support (AMD/Universal):**
- AMD RX 5000/6000/7000 series
- Cross-platform compatibility
- Fallback for non-NVIDIA GPUs

**Files:**
```
gpu/
├── cuda/
│   ├── sha256_cuda.cu      # Bitcoin GPU mining
│   ├── ethash_cuda.cu      # Ethereum GPU mining
│   ├── device_manager.cu   # GPU device management
│   └── CMakeLists.txt
├── opencl/
│   ├── sha256_opencl.cl    # Bitcoin OpenCL kernel
│   ├── ethash_opencl.cl    # Ethereum OpenCL kernel
│   ├── device_manager.cpp  # OpenCL device mgmt
│   └── CMakeLists.txt
└── gpu_benchmark.cpp       # GPU performance testing
```

---

### 4. Hardware Monitor (`monitor/`)
**Language:** C++
**Purpose:** Real-time hardware monitoring and safety

**Monitored Metrics:**
- **Temperature:** CPU/GPU/VRM
- **Power:** Wattage consumption
- **Clock speeds:** CPU/GPU frequencies
- **Fan speeds:** Cooling system RPM
- **Memory:** RAM/VRAM usage
- **Load:** CPU/GPU utilization

**Safety Features:**
- Auto-shutdown at critical temps (85°C CPU, 90°C GPU)
- Power limit enforcement
- Thermal throttling
- Emergency stop mechanism
- Hardware health alerts

**Files:**
```
monitor/
├── hardware_monitor.cpp    # Main monitor
├── sensors/
│   ├── cpu_temp.cpp        # CPU temperature (lm-sensors)
│   ├── gpu_temp.cpp        # GPU temperature (NVML/AMD)
│   ├── power_monitor.cpp   # Power consumption
│   ├── fan_control.cpp     # Fan speed control
│   └── clock_monitor.cpp   # Frequency monitoring
├── safety_controller.cpp   # Emergency controls
└── CMakeLists.txt
```

---

### 5. Resource Lending System (`lending/`)
**Language:** C++
**Purpose:** Allow other users to use your hardware

**Features:**
- Secure sandboxing (containers/VMs)
- Resource allocation (CPU cores, GPU percentage)
- Time limits and scheduling
- Usage accounting
- Network isolation
- Data privacy (no disk access)
- Proof-of-work verification

**Files:**
```
lending/
├── resource_lender.cpp     # Main lending service
├── sandbox/
│   ├── container.cpp       # Container management
│   ├── isolation.cpp       # Resource isolation
│   └── security.cpp        # Security enforcement
├── scheduler.cpp           # Request scheduling
├── accounting.cpp          # Usage tracking
└── CMakeLists.txt
```

---

### 6. Network Layer (`network/`)
**Language:** C++
**Purpose:** P2P communication and coordination

**Features:**
- P2P node discovery
- Encrypted communication (TLS 1.3)
- Work distribution
- Result verification
- Node reputation tracking
- DHT (Distributed Hash Table)
- NAT traversal

**Files:**
```
network/
├── p2p_node.cpp            # P2P node implementation
├── discovery.cpp           # Node discovery
├── protocol.cpp            # Network protocol
├── encryption.cpp          # TLS/encryption
├── dht.cpp                 # DHT implementation
└── CMakeLists.txt
```

---

### 7. API Client (`api/`)
**Language:** C++
**Purpose:** Integration with MineHub web platform

**Features:**
- REST API client
- WebSocket client for real-time updates
- Authentication (JWT)
- Mining request fetching
- Status reporting
- Transaction submission

**Files:**
```
api/
├── api_client.cpp          # REST API client
├── websocket_client.cpp    # WebSocket client
├── auth.cpp                # Authentication
├── request_handler.cpp     # Request processing
└── CMakeLists.txt
```

---

### 8. Configuration (`config/`)
**Language:** JSON/TOML
**Purpose:** User configuration

**Files:**
```
config/
├── minehub.toml            # Main configuration
├── pools.json              # Mining pool list
├── algorithms.json         # Algorithm settings
└── hardware.json           # Hardware limits
```

**Example Configuration:**
```toml
[general]
mode = "hybrid"  # "mine", "lend", "hybrid"
log_level = "info"

[mining]
enabled = true
algorithm = "sha256"  # or "ethash", "randomx"
pool_url = "stratum+tcp://pool.example.com:3333"
wallet_address = "bc1q..."
cpu_threads = 8
gpu_enabled = true
gpu_devices = [0, 1]  # Which GPUs to use

[lending]
enabled = true
max_cpu_percent = 70
max_gpu_percent = 80
max_hours_per_day = 12
allow_anonymous = false

[hardware]
max_cpu_temp = 80
max_gpu_temp = 85
max_power_watts = 300
emergency_shutdown_temp = 90

[safety]
enable_thermal_protection = true
enable_power_limit = true
auto_fan_control = true

[network]
p2p_port = 9876
api_endpoint = "https://api.minehub.io"
enable_upnp = true

[api]
enabled = true
auth_token = "your-jwt-token"
```

---

## System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                      MineHub Web Platform                   │
│                    (REST API + WebSocket)                   │
└────────────────────────┬────────────────────────────────────┘
                         │
                         │ HTTPS/WSS
                         │
┌────────────────────────▼────────────────────────────────────┐
│                      API Client (C++)                       │
│          JWT Auth │ Request Handler │ WebSocket             │
└────────────────────────┬────────────────────────────────────┘
                         │
        ┌────────────────┼────────────────┐
        │                │                │
┌───────▼──────┐  ┌──────▼──────┐  ┌─────▼──────┐
│ Mining Engine│  │  Resource   │  │  Hardware  │
│   (C++/Rust) │  │   Lending   │  │  Monitor   │
│              │  │    (C++)    │  │   (C++)    │
│ • SHA-256    │  │             │  │            │
│ • Ethash     │  │ • Sandbox   │  │ • Temp     │
│ • RandomX    │  │ • Allocate  │  │ • Power    │
└──────┬───────┘  └──────┬──────┘  └─────┬──────┘
       │                 │                │
       │                 │                │
┌──────▼─────────────────▼────────────────▼──────┐
│            Kernel Module (C)                   │
│  • CPU Control   • GPU Access   • Memory Mgmt  │
│  • Resource Isolation   • Security Sandbox     │
└──────┬─────────────────┬────────────────┬──────┘
       │                 │                │
┌──────▼──────┐   ┌──────▼──────┐  ┌─────▼──────┐
│  CPU Cores  │   │  GPU Devices│  │   Memory   │
│  (Hardware) │   │  (CUDA/OCL) │  │ (RAM/VRAM) │
└─────────────┘   └─────────────┘  └────────────┘
```

---

## Data Flow

### 1. Mining Mode
```
User Starts Mining
    ↓
API Client fetches mining request from platform
    ↓
Mining Engine receives work from pool
    ↓
Work distributed to CPU threads + GPU
    ↓
Kernel module pins CPU cores, allocates GPU
    ↓
Mining algorithms search for valid nonce
    ↓
Valid share found
    ↓
Submit to pool + report to platform
    ↓
Earnings credited to user
```

### 2. Lending Mode
```
User enables lending
    ↓
API Client registers as lender on platform
    ↓
Remote user requests resources
    ↓
Resource Lending creates sandbox
    ↓
Kernel module isolates CPU/GPU/memory
    ↓
Remote work executes in sandbox
    ↓
Results verified and returned
    ↓
Usage accounted and reported
    ↓
Earnings credited to lender
```

---

## Security Model

### Kernel-Level Security
- **Capability-based access control**
- **Seccomp filtering** (restrict syscalls)
- **Namespace isolation** (PID, network, mount)
- **CGroups** for resource limits
- **AppArmor/SELinux** policies

### Network Security
- **TLS 1.3** for all communications
- **Certificate pinning** for API
- **Encrypted P2P** messaging
- **DDoS protection**
- **Rate limiting**

### Data Privacy
- **No disk access** for lent resources
- **Memory isolation** between tasks
- **Network segmentation**
- **Audit logging**

---

## Build System

### Dependencies
**System:**
- Linux kernel headers (5.10+)
- GCC/Clang compiler
- CMake 3.20+
- CUDA Toolkit (for NVIDIA)
- OpenCL SDK (for AMD)

**Libraries:**
- libssl (OpenSSL)
- libcurl (HTTP client)
- websocketpp (WebSocket)
- nlohmann/json (JSON parsing)
- spdlog (logging)
- lm-sensors (hardware monitoring)
- NVML (NVIDIA Management Library)

### Build Commands
```bash
# Build kernel module
cd kernel && make

# Build mining engine
mkdir build && cd build
cmake .. -DCMAKE_BUILD_TYPE=Release
make -j$(nproc)

# Install
sudo make install

# Load kernel module
sudo insmod minehub_core.ko
```

---

## Installation

### System Requirements
- **OS:** Linux (Ubuntu 20.04+, Fedora 35+, Arch)
- **CPU:** x86_64, 4+ cores
- **RAM:** 8GB minimum
- **GPU:** NVIDIA GTX 1060+ or AMD RX 580+
- **Disk:** 10GB free space
- **Network:** Broadband internet

### Installation Steps
```bash
# Install dependencies
sudo apt install build-essential linux-headers-$(uname -r) \
    cmake libssl-dev libcurl4-openssl-dev lm-sensors

# NVIDIA users: Install CUDA
sudo apt install nvidia-cuda-toolkit

# Build and install
./scripts/build.sh
sudo ./scripts/install.sh

# Configure
sudo cp config/minehub.toml /etc/minehub/
sudo nano /etc/minehub/minehub.toml

# Start service
sudo systemctl start minehub
sudo systemctl enable minehub
```

---

## Performance Targets

### Mining Performance
- **CPU (SHA-256):** 100-500 MH/s (16-core)
- **GPU (SHA-256):** 1-5 GH/s (RTX 3080)
- **GPU (Ethash):** 80-100 MH/s (RTX 3080)
- **Efficiency:** 95%+ of theoretical maximum

### Resource Lending
- **Latency:** <50ms overhead
- **Throughput:** 90%+ of bare metal
- **Isolation:** Complete security separation
- **Overhead:** <5% performance penalty

---

## Roadmap

**Phase 1 (Current):**
- ✅ Architecture design
- ⏳ Kernel module implementation
- ⏳ SHA-256 CPU mining
- ⏳ Basic hardware monitoring
- ⏳ API integration

**Phase 2:**
- GPU mining (CUDA)
- Resource lending system
- P2P networking
- Advanced safety features

**Phase 3:**
- Multiple algorithm support
- OpenCL support
- Auto-tuning and optimization
- Advanced monitoring dashboard

---

**This is a complete rewrite focusing on actual mining capabilities!** 🚀⛏️
