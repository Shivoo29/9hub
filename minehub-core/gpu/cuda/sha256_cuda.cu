/*
 * MineHub Core - CUDA SHA-256 GPU Miner
 *
 * GPU-accelerated SHA-256 mining for Bitcoin using NVIDIA CUDA.
 * Optimized for RTX 30/40 series and GTX 10/16/20 series.
 *
 * Copyright (C) 2025 MineHub
 */

#include "sha256_cuda.cuh"
#include <cuda_runtime.h>
#include <device_launch_parameters.h>
#include <stdio.h>

// SHA-256 constants (same as CPU version)
__constant__ uint32_t d_K[64] = {
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5,
    0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
    0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc,
    0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7,
    0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
    0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3,
    0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5,
    0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
    0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
};

// SHA-256 initial hash values
__constant__ uint32_t d_H0[8] = {
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
};

// Rotate right
#define CUDA_ROTR(x, n) (((x) >> (n)) | ((x) << (32 - (n))))

// SHA-256 functions
#define CUDA_CH(x, y, z) (((x) & (y)) ^ (~(x) & (z)))
#define CUDA_MAJ(x, y, z) (((x) & (y)) ^ ((x) & (z)) ^ ((y) & (z)))
#define CUDA_EP0(x) (CUDA_ROTR(x, 2) ^ CUDA_ROTR(x, 13) ^ CUDA_ROTR(x, 22))
#define CUDA_EP1(x) (CUDA_ROTR(x, 6) ^ CUDA_ROTR(x, 11) ^ CUDA_ROTR(x, 25))
#define CUDA_SIG0(x) (CUDA_ROTR(x, 7) ^ CUDA_ROTR(x, 18) ^ ((x) >> 3))
#define CUDA_SIG1(x) (CUDA_ROTR(x, 17) ^ CUDA_ROTR(x, 19) ^ ((x) >> 10))

/*
 * SHA-256 transform on GPU
 */
__device__ void sha256_transform_gpu(uint32_t state[8], const uint8_t block[64])
{
    uint32_t a, b, c, d, e, f, g, h, t1, t2, m[64];
    int i;

    // Prepare message schedule
    #pragma unroll
    for (i = 0; i < 16; i++) {
        m[i] = (block[i * 4] << 24) | (block[i * 4 + 1] << 16) |
               (block[i * 4 + 2] << 8) | block[i * 4 + 3];
    }

    #pragma unroll
    for (i = 16; i < 64; i++) {
        m[i] = CUDA_SIG1(m[i - 2]) + m[i - 7] + CUDA_SIG0(m[i - 15]) + m[i - 16];
    }

    // Initialize working variables
    a = state[0];
    b = state[1];
    c = state[2];
    d = state[3];
    e = state[4];
    f = state[5];
    g = state[6];
    h = state[7];

    // Main loop
    #pragma unroll
    for (i = 0; i < 64; i++) {
        t1 = h + CUDA_EP1(e) + CUDA_CH(e, f, g) + d_K[i] + m[i];
        t2 = CUDA_EP0(a) + CUDA_MAJ(a, b, c);
        h = g;
        g = f;
        f = e;
        e = d + t1;
        d = c;
        c = b;
        b = a;
        a = t1 + t2;
    }

    // Add compressed chunk
    state[0] += a;
    state[1] += b;
    state[2] += c;
    state[3] += d;
    state[4] += e;
    state[5] += f;
    state[6] += g;
    state[7] += h;
}

/*
 * Double SHA-256 on GPU
 */
__device__ void double_sha256_gpu(const uint8_t* input, size_t len, uint8_t output[32])
{
    uint32_t state1[8], state2[8];
    uint8_t hash1[32];
    uint8_t block[64];
    int i;

    // First SHA-256
    #pragma unroll
    for (i = 0; i < 8; i++) {
        state1[i] = d_H0[i];
    }

    // Process first block (80 bytes for Bitcoin header fits in 2 blocks)
    for (i = 0; i < 64; i++) {
        block[i] = (i < len) ? input[i] : 0;
    }
    sha256_transform_gpu(state1, block);

    // Second block with padding
    for (i = 0; i < 64; i++) {
        if (i < len - 64) {
            block[i] = input[64 + i];
        } else if (i == len - 64) {
            block[i] = 0x80;
        } else {
            block[i] = 0;
        }
    }

    // Length in bits (80 bytes = 640 bits)
    block[62] = (len * 8) >> 8;
    block[63] = (len * 8) & 0xFF;

    sha256_transform_gpu(state1, block);

    // Convert state to bytes
    #pragma unroll
    for (i = 0; i < 8; i++) {
        hash1[i * 4] = (state1[i] >> 24) & 0xFF;
        hash1[i * 4 + 1] = (state1[i] >> 16) & 0xFF;
        hash1[i * 4 + 2] = (state1[i] >> 8) & 0xFF;
        hash1[i * 4 + 3] = state1[i] & 0xFF;
    }

    // Second SHA-256
    #pragma unroll
    for (i = 0; i < 8; i++) {
        state2[i] = d_H0[i];
    }

    for (i = 0; i < 64; i++) {
        block[i] = 0;
    }
    for (i = 0; i < 32; i++) {
        block[i] = hash1[i];
    }
    block[32] = 0x80;
    block[62] = 0x01;
    block[63] = 0x00;

    sha256_transform_gpu(state2, block);

    // Convert final state to bytes
    #pragma unroll
    for (i = 0; i < 8; i++) {
        output[i * 4] = (state2[i] >> 24) & 0xFF;
        output[i * 4 + 1] = (state2[i] >> 16) & 0xFF;
        output[i * 4 + 2] = (state2[i] >> 8) & 0xFF;
        output[i * 4 + 3] = state2[i] & 0xFF;
    }
}

/*
 * Check if hash meets target
 */
__device__ bool check_hash_gpu(const uint8_t hash[32], const uint8_t target[32])
{
    // Compare in reverse (big-endian)
    for (int i = 31; i >= 0; i--) {
        if (hash[i] < target[i])
            return true;
        if (hash[i] > target[i])
            return false;
    }
    return true;
}

/*
 * CUDA Kernel - Mine with GPU
 * Each thread tries a different nonce
 */
__global__ void sha256_mine_kernel(
    const uint8_t* block_header,
    const uint8_t* target,
    uint64_t nonce_start,
    uint32_t* found_flag,
    uint64_t* found_nonce,
    uint8_t* found_hash)
{
    // Calculate this thread's nonce
    uint64_t thread_id = blockIdx.x * blockDim.x + threadIdx.x;
    uint64_t nonce = nonce_start + thread_id;

    // Copy block header to local memory
    uint8_t header[80];
    #pragma unroll
    for (int i = 0; i < 80; i++) {
        header[i] = block_header[i];
    }

    // Update nonce in header (bytes 76-79, little-endian)
    header[76] = nonce & 0xFF;
    header[77] = (nonce >> 8) & 0xFF;
    header[78] = (nonce >> 16) & 0xFF;
    header[79] = (nonce >> 24) & 0xFF;

    // Compute hash
    uint8_t hash[32];
    double_sha256_gpu(header, 80, hash);

    // Check if valid
    if (check_hash_gpu(hash, target)) {
        // Atomic operation to ensure only one thread reports
        uint32_t old = atomicCAS(found_flag, 0, 1);
        if (old == 0) {
            *found_nonce = nonce;
            #pragma unroll
            for (int i = 0; i < 32; i++) {
                found_hash[i] = hash[i];
            }
        }
    }
}

/*
 * Host function - Launch GPU mining
 */
extern "C" {

CUDAMiningResult cuda_mine_sha256(
    const uint8_t* block_header,
    const uint8_t* target,
    uint64_t nonce_start,
    uint64_t nonce_count,
    int device_id)
{
    CUDAMiningResult result;
    result.found = false;
    result.hashes_computed = nonce_count;
    result.nonce = 0;

    // Set device
    cudaSetDevice(device_id);

    // Allocate device memory
    uint8_t *d_header, *d_target, *d_found_hash;
    uint32_t *d_found_flag;
    uint64_t *d_found_nonce;

    cudaMalloc(&d_header, 80);
    cudaMalloc(&d_target, 32);
    cudaMalloc(&d_found_flag, sizeof(uint32_t));
    cudaMalloc(&d_found_nonce, sizeof(uint64_t));
    cudaMalloc(&d_found_hash, 32);

    // Copy data to device
    cudaMemcpy(d_header, block_header, 80, cudaMemcpyHostToDevice);
    cudaMemcpy(d_target, target, 32, cudaMemcpyHostToDevice);

    uint32_t zero = 0;
    cudaMemcpy(d_found_flag, &zero, sizeof(uint32_t), cudaMemcpyHostToDevice);

    // Launch parameters
    int threads_per_block = 256;
    int num_blocks = (nonce_count + threads_per_block - 1) / threads_per_block;

    // Launch kernel
    sha256_mine_kernel<<<num_blocks, threads_per_block>>>(
        d_header, d_target, nonce_start,
        d_found_flag, d_found_nonce, d_found_hash);

    // Wait for completion
    cudaDeviceSynchronize();

    // Check for errors
    cudaError_t error = cudaGetLastError();
    if (error != cudaSuccess) {
        printf("CUDA error: %s\n", cudaGetErrorString(error));
    }

    // Copy results back
    uint32_t found_flag;
    cudaMemcpy(&found_flag, d_found_flag, sizeof(uint32_t), cudaMemcpyDeviceToHost);

    if (found_flag) {
        result.found = true;
        cudaMemcpy(&result.nonce, d_found_nonce, sizeof(uint64_t), cudaMemcpyDeviceToHost);
        cudaMemcpy(result.hash, d_found_hash, 32, cudaMemcpyDeviceToHost);
    }

    // Free device memory
    cudaFree(d_header);
    cudaFree(d_target);
    cudaFree(d_found_flag);
    cudaFree(d_found_nonce);
    cudaFree(d_found_hash);

    return result;
}

/*
 * Get GPU device information
 */
int cuda_get_device_count()
{
    int count = 0;
    cudaGetDeviceCount(&count);
    return count;
}

void cuda_get_device_info(int device_id, CUDADeviceInfo* info)
{
    cudaDeviceProp prop;
    cudaGetDeviceProperties(&prop, device_id);

    snprintf(info->name, sizeof(info->name), "%s", prop.name);
    info->compute_capability_major = prop.major;
    info->compute_capability_minor = prop.minor;
    info->total_memory = prop.totalGlobalMem;
    info->multiprocessor_count = prop.multiProcessorCount;
    info->max_threads_per_block = prop.maxThreadsPerBlock;
    info->clock_rate = prop.clockRate;
}

/*
 * Estimate GPU hashrate
 */
double cuda_estimate_hashrate(int device_id)
{
    // Simple benchmark
    uint8_t dummy_header[80] = {0};
    uint8_t dummy_target[32];
    memset(dummy_target, 0xFF, 32);

    // Try 1 million hashes
    auto start = std::chrono::steady_clock::now();
    cuda_mine_sha256(dummy_header, dummy_target, 0, 1000000, device_id);
    auto end = std::chrono::steady_clock::now();

    double elapsed = std::chrono::duration<double>(end - start).count();
    return 1000000.0 / elapsed;
}

} // extern "C"
