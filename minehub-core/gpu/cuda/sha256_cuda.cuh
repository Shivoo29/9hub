/*
 * MineHub Core - CUDA SHA-256 GPU Miner Header
 *
 * Copyright (C) 2025 MineHub
 */

#ifndef SHA256_CUDA_CUH
#define SHA256_CUDA_CUH

#include <stdint.h>
#include <cstring>
#include <chrono>

#ifdef __cplusplus
extern "C" {
#endif

// Mining result from GPU
struct CUDAMiningResult {
    bool found;
    uint64_t nonce;
    uint8_t hash[32];
    uint64_t hashes_computed;
};

// GPU device information
struct CUDADeviceInfo {
    char name[256];
    int compute_capability_major;
    int compute_capability_minor;
    size_t total_memory;
    int multiprocessor_count;
    int max_threads_per_block;
    int clock_rate;
};

// Mine SHA-256 on GPU
CUDAMiningResult cuda_mine_sha256(
    const uint8_t* block_header,
    const uint8_t* target,
    uint64_t nonce_start,
    uint64_t nonce_count,
    int device_id);

// Get number of CUDA devices
int cuda_get_device_count();

// Get device information
void cuda_get_device_info(int device_id, CUDADeviceInfo* info);

// Estimate hashrate for a device
double cuda_estimate_hashrate(int device_id);

#ifdef __cplusplus
}
#endif

#endif // SHA256_CUDA_CUH
