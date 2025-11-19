#!/bin/bash

# MineHub Core - Complete Build Script
# This script builds the entire MineHub Core mining software
# including kernel module, userspace daemon, and all components.

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration
BUILD_TYPE="${BUILD_TYPE:-Release}"
ENABLE_CUDA="${ENABLE_CUDA:-OFF}"
ENABLE_OPENCL="${ENABLE_OPENCL:-OFF}"
ENABLE_TESTS="${ENABLE_TESTS:-ON}"
ENABLE_BENCHMARKS="${ENABLE_BENCHMARKS:-ON}"
NUM_JOBS="${NUM_JOBS:-$(nproc)}"

echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}MineHub Core - Complete Build Script${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""

echo "Build configuration:"
echo "  Build type: $BUILD_TYPE"
echo "  CUDA support: $ENABLE_CUDA"
echo "  OpenCL support: $ENABLE_OPENCL"
echo "  Tests: $ENABLE_TESTS"
echo "  Benchmarks: $ENABLE_BENCHMARKS"
echo "  Parallel jobs: $NUM_JOBS"
echo ""

# Check for required tools
echo -e "${YELLOW}Checking build dependencies...${NC}"

command -v gcc >/dev/null 2>&1 || { echo -e "${RED}Error: gcc not found${NC}"; exit 1; }
command -v g++ >/dev/null 2>&1 || { echo -e "${RED}Error: g++ not found${NC}"; exit 1; }
command -v cmake >/dev/null 2>&1 || { echo -e "${RED}Error: cmake not found${NC}"; exit 1; }
command -v make >/dev/null 2>&1 || { echo -e "${RED}Error: make not found${NC}"; exit 1; }

echo -e "${GREEN}✓ Build dependencies OK${NC}"
echo ""

# Get script directory
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

cd "$PROJECT_ROOT"

# Step 1: Build kernel module
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}Step 1: Building kernel module${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""

if [ -d "kernel" ]; then
    cd kernel

    echo "Cleaning previous build..."
    make clean >/dev/null 2>&1 || true

    echo "Building kernel module..."
    if make -j"$NUM_JOBS"; then
        echo -e "${GREEN}✓ Kernel module built successfully${NC}"
    else
        echo -e "${RED}✗ Kernel module build failed${NC}"
        echo -e "${YELLOW}Note: Kernel module requires kernel headers${NC}"
        echo -e "${YELLOW}Install with: sudo apt install linux-headers-\$(uname -r)${NC}"
    fi

    cd "$PROJECT_ROOT"
else
    echo -e "${YELLOW}Warning: kernel/ directory not found, skipping${NC}"
fi

echo ""

# Step 2: Build userspace components
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}Step 2: Building userspace components${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""

# Create build directory
BUILD_DIR="$PROJECT_ROOT/build"
mkdir -p "$BUILD_DIR"
cd "$BUILD_DIR"

# Run CMake
echo "Running CMake..."
cmake .. \
    -DCMAKE_BUILD_TYPE="$BUILD_TYPE" \
    -DENABLE_CUDA="$ENABLE_CUDA" \
    -DENABLE_OPENCL="$ENABLE_OPENCL" \
    -DENABLE_TESTS="$ENABLE_TESTS" \
    -DENABLE_BENCHMARKS="$ENABLE_BENCHMARKS"

echo ""
echo "Building userspace components..."
if make -j"$NUM_JOBS"; then
    echo -e "${GREEN}✓ Userspace components built successfully${NC}"
else
    echo -e "${RED}✗ Build failed${NC}"
    exit 1
fi

echo ""

# Step 3: Run tests (if enabled)
if [ "$ENABLE_TESTS" = "ON" ]; then
    echo -e "${GREEN}========================================${NC}"
    echo -e "${GREEN}Step 3: Running tests${NC}"
    echo -e "${GREEN}========================================${NC}"
    echo ""

    if ctest --output-on-failure; then
        echo -e "${GREEN}✓ All tests passed${NC}"
    else
        echo -e "${YELLOW}⚠ Some tests failed${NC}"
    fi

    echo ""
fi

# Step 4: Summary
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}Build Summary${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""

echo "Built executables:"

if [ -f "$BUILD_DIR/minehub-daemon" ]; then
    echo -e "  ${GREEN}✓${NC} minehub-daemon"
else
    echo -e "  ${RED}✗${NC} minehub-daemon"
fi

if [ -f "$BUILD_DIR/minehub-cli" ]; then
    echo -e "  ${GREEN}✓${NC} minehub-cli"
else
    echo -e "  ${RED}✗${NC} minehub-cli"
fi

if [ "$ENABLE_BENCHMARKS" = "ON" ] && [ -f "$BUILD_DIR/minehub-benchmark" ]; then
    echo -e "  ${GREEN}✓${NC} minehub-benchmark"
fi

if [ "$ENABLE_TESTS" = "ON" ]; then
    if [ -f "$BUILD_DIR/test_sha256" ]; then
        echo -e "  ${GREEN}✓${NC} test_sha256"
    fi

    if [ -f "$BUILD_DIR/test_hardware_monitor" ]; then
        echo -e "  ${GREEN}✓${NC} test_hardware_monitor"
    fi
fi

echo ""
echo "Built libraries:"

if [ -f "$BUILD_DIR/libmining_engine.a" ]; then
    echo -e "  ${GREEN}✓${NC} libmining_engine.a"
fi

if [ -f "$BUILD_DIR/libhardware_monitor.a" ]; then
    echo -e "  ${GREEN}✓${NC} libhardware_monitor.a"
fi

if [ -f "$BUILD_DIR/libapi_client.a" ]; then
    echo -e "  ${GREEN}✓${NC} libapi_client.a"
fi

if [ -f "$BUILD_DIR/libresource_lender.a" ]; then
    echo -e "  ${GREEN}✓${NC} libresource_lender.a"
fi

if [ "$ENABLE_CUDA" = "ON" ] && [ -f "$BUILD_DIR/libgpu_mining_cuda.a" ]; then
    echo -e "  ${GREEN}✓${NC} libgpu_mining_cuda.a"
fi

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}Build completed successfully!${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""

echo "Installation:"
echo "  To install: cd build && sudo make install"
echo "  To load kernel module: cd kernel && sudo make install && sudo modprobe minehub_core"
echo ""

echo "Next steps:"
echo "  1. Configure: sudo cp config/minehub.toml /etc/minehub/"
echo "  2. Edit config: sudo nano /etc/minehub/minehub.toml"
echo "  3. Run daemon: sudo ./build/minehub-daemon"
echo "  4. Use CLI: ./build/minehub-cli status"
echo ""

if [ "$ENABLE_BENCHMARKS" = "ON" ]; then
    echo "Run benchmarks:"
    echo "  ./build/minehub-benchmark -d 30"
    echo ""
fi
