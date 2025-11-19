# MineHub Core - CMake Build Configuration

cmake_minimum_required(VERSION 3.20)
project(MineHubCore VERSION 1.0.0 LANGUAGES CXX C)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_C_STANDARD 11)
set(CMAKE_C_STANDARD_REQUIRED ON)

# Build options
option(ENABLE_CUDA "Enable CUDA GPU mining" OFF)
option(ENABLE_OPENCL "Enable OpenCL GPU mining" OFF)
option(ENABLE_TESTS "Build tests" ON)
option(ENABLE_BENCHMARKS "Build benchmarks" ON)

# Compiler flags
set(CMAKE_CXX_FLAGS "${CMAKE_CXX_FLAGS} -Wall -Wextra -Wpedantic")
set(CMAKE_CXX_FLAGS_RELEASE "${CMAKE_CXX_FLAGS_RELEASE} -O3 -march=native -mtune=native")
set(CMAKE_CXX_FLAGS_DEBUG "${CMAKE_CXX_FLAGS_DEBUG} -g -O0")

# Find packages
find_package(Threads REQUIRED)
find_package(OpenSSL REQUIRED)
find_package(CURL REQUIRED)

# Include directories
include_directories(
    ${CMAKE_SOURCE_DIR}/engine
    ${CMAKE_SOURCE_DIR}/monitor
    ${CMAKE_SOURCE_DIR}/api
    ${CMAKE_SOURCE_DIR}/network
)

# Mining Engine Library
add_library(mining_engine STATIC
    engine/algorithms/sha256_miner.cpp
    engine/algorithms/ethash_miner.cpp
    engine/algorithms/randomx_miner.cpp
    engine/pool/stratum_client.cpp
)

target_link_libraries(mining_engine
    Threads::Threads
)

# Hardware Monitor Library
add_library(hardware_monitor STATIC
    monitor/hardware_monitor.cpp
)

target_link_libraries(hardware_monitor
    Threads::Threads
)

# API Client Library
add_library(api_client STATIC
    api/api_client.cpp
)

target_link_libraries(api_client
    CURL::libcurl
    Threads::Threads
)

# Resource Lending Library
add_library(resource_lender STATIC
    lending/resource_lender.cpp
)

target_link_libraries(resource_lender
    Threads::Threads
)

# CUDA Support
if(ENABLE_CUDA)
    enable_language(CUDA)
    find_package(CUDAToolkit REQUIRED)

    add_library(gpu_mining_cuda STATIC
        gpu/cuda/sha256_cuda.cu
    )

    target_link_libraries(gpu_mining_cuda
        CUDA::cudart
        CUDA::cuda_driver
    )

    add_definitions(-DENABLE_CUDA)
endif()

# OpenCL Support
if(ENABLE_OPENCL)
    find_package(OpenCL REQUIRED)

    add_library(gpu_mining_opencl STATIC
        # gpu/opencl/device_manager.cpp  # To be implemented
    )

    target_link_libraries(gpu_mining_opencl
        OpenCL::OpenCL
    )

    add_definitions(-DENABLE_OPENCL)
endif()

# Main daemon executable
add_executable(minehub-daemon
    daemon/main.cpp
)

target_link_libraries(minehub-daemon
    mining_engine
    hardware_monitor
    api_client
    resource_lender
    Threads::Threads
    OpenSSL::SSL
    OpenSSL::Crypto
    CURL::libcurl
)

if(ENABLE_CUDA)
    target_link_libraries(minehub-daemon gpu_mining_cuda)
endif()

if(ENABLE_OPENCL)
    target_link_libraries(minehub-daemon gpu_mining_opencl)
endif()

# CLI tool
add_executable(minehub-cli
    cli/main.cpp
)

# Benchmarks
if(ENABLE_BENCHMARKS)
    add_executable(minehub-benchmark
        benchmarks/mining_benchmark.cpp
    )

    target_link_libraries(minehub-benchmark
        mining_engine
        Threads::Threads
    )
endif()

# Tests
if(ENABLE_TESTS)
    enable_testing()

    add_executable(test_sha256
        tests/test_sha256.cpp
    )

    target_link_libraries(test_sha256
        mining_engine
        Threads::Threads
    )

    add_test(NAME SHA256Test COMMAND test_sha256)

    add_executable(test_hardware_monitor
        tests/test_hardware_monitor.cpp
    )

    target_link_libraries(test_hardware_monitor
        hardware_monitor
        Threads::Threads
    )

    add_test(NAME HardwareMonitorTest COMMAND test_hardware_monitor)
endif()

# Installation
install(TARGETS minehub-daemon minehub-cli
    RUNTIME DESTINATION bin
)

install(FILES config/minehub.toml
    DESTINATION /etc/minehub
    PERMISSIONS OWNER_READ OWNER_WRITE GROUP_READ WORLD_READ
)

# Print configuration summary
message(STATUS "")
message(STATUS "MineHub Core Build Configuration:")
message(STATUS "  Version: ${PROJECT_VERSION}")
message(STATUS "  Build type: ${CMAKE_BUILD_TYPE}")
message(STATUS "  C++ compiler: ${CMAKE_CXX_COMPILER_ID} ${CMAKE_CXX_COMPILER_VERSION}")
message(STATUS "  C++ flags: ${CMAKE_CXX_FLAGS}")
message(STATUS "  CUDA support: ${ENABLE_CUDA}")
message(STATUS "  OpenCL support: ${ENABLE_OPENCL}")
message(STATUS "  Tests: ${ENABLE_TESTS}")
message(STATUS "  Benchmarks: ${ENABLE_BENCHMARKS}")
message(STATUS "")
