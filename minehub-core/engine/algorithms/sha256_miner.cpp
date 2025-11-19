/*
 * MineHub Core - SHA-256 CPU Miner
 *
 * Bitcoin SHA-256 mining implementation with optimizations.
 *
 * Copyright (C) 2025 MineHub
 */

#include "sha256_miner.hpp"
#include <cstring>
#include <immintrin.h>  // AVX2 intrinsics

namespace minehub {

// SHA-256 constants
static const uint32_t K[64] = {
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
static const uint32_t H0[8] = {
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
};

// Rotate right
#define ROTR(x, n) (((x) >> (n)) | ((x) << (32 - (n))))

// SHA-256 functions
#define CH(x, y, z) (((x) & (y)) ^ (~(x) & (z)))
#define MAJ(x, y, z) (((x) & (y)) ^ ((x) & (z)) ^ ((y) & (z)))
#define EP0(x) (ROTR(x, 2) ^ ROTR(x, 13) ^ ROTR(x, 22))
#define EP1(x) (ROTR(x, 6) ^ ROTR(x, 11) ^ ROTR(x, 25))
#define SIG0(x) (ROTR(x, 7) ^ ROTR(x, 18) ^ ((x) >> 3))
#define SIG1(x) (ROTR(x, 17) ^ ROTR(x, 19) ^ ((x) >> 10))

SHA256Miner::SHA256Miner() {
    // Initialize state
}

SHA256Miner::~SHA256Miner() {
    // Cleanup
}

/*
 * SHA-256 transform (single block)
 */
void SHA256Miner::sha256_transform(uint32_t state[8], const uint8_t block[64]) {
    uint32_t a, b, c, d, e, f, g, h, t1, t2, m[64];
    int i;

    // Prepare message schedule
    for (i = 0; i < 16; i++) {
        m[i] = (block[i * 4] << 24) | (block[i * 4 + 1] << 16) |
               (block[i * 4 + 2] << 8) | block[i * 4 + 3];
    }

    for (i = 16; i < 64; i++) {
        m[i] = SIG1(m[i - 2]) + m[i - 7] + SIG0(m[i - 15]) + m[i - 16];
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
    for (i = 0; i < 64; i++) {
        t1 = h + EP1(e) + CH(e, f, g) + K[i] + m[i];
        t2 = EP0(a) + MAJ(a, b, c);
        h = g;
        g = f;
        f = e;
        e = d + t1;
        d = c;
        c = b;
        b = a;
        a = t1 + t2;
    }

    // Add compressed chunk to current hash value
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
 * Double SHA-256 hash (Bitcoin uses SHA-256(SHA-256(x)))
 */
void SHA256Miner::double_sha256(const uint8_t* input, size_t len, uint8_t output[32]) {
    uint32_t state1[8], state2[8];
    uint8_t hash1[32];

    // First SHA-256
    memcpy(state1, H0, sizeof(state1));

    // Process input blocks
    size_t num_blocks = (len + 8) / 64 + 1;
    uint8_t block[64];

    for (size_t i = 0; i < num_blocks; i++) {
        memset(block, 0, 64);

        if (i < len / 64) {
            memcpy(block, input + i * 64, 64);
        } else {
            // Last block with padding
            size_t remaining = len - i * 64;
            memcpy(block, input + i * 64, remaining);
            block[remaining] = 0x80;

            if (remaining >= 56) {
                sha256_transform(state1, block);
                memset(block, 0, 64);
            }

            // Append length in bits
            uint64_t bit_len = len * 8;
            for (int j = 0; j < 8; j++) {
                block[63 - j] = (bit_len >> (j * 8)) & 0xFF;
            }
        }

        sha256_transform(state1, block);
    }

    // Convert state to bytes
    for (int i = 0; i < 8; i++) {
        hash1[i * 4] = (state1[i] >> 24) & 0xFF;
        hash1[i * 4 + 1] = (state1[i] >> 16) & 0xFF;
        hash1[i * 4 + 2] = (state1[i] >> 8) & 0xFF;
        hash1[i * 4 + 3] = state1[i] & 0xFF;
    }

    // Second SHA-256
    memcpy(state2, H0, sizeof(state2));
    memset(block, 0, 64);
    memcpy(block, hash1, 32);
    block[32] = 0x80;

    // Length is 32 bytes = 256 bits
    block[62] = 0x01;
    block[63] = 0x00;

    sha256_transform(state2, block);

    // Convert final state to bytes
    for (int i = 0; i < 8; i++) {
        output[i * 4] = (state2[i] >> 24) & 0xFF;
        output[i * 4 + 1] = (state2[i] >> 16) & 0xFF;
        output[i * 4 + 2] = (state2[i] >> 8) & 0xFF;
        output[i * 4 + 3] = state2[i] & 0xFF;
    }
}

/*
 * Check if hash meets target difficulty
 */
bool SHA256Miner::check_hash(const uint8_t hash[32], const uint8_t target[32]) {
    // Compare hash with target (big-endian)
    for (int i = 31; i >= 0; i--) {
        if (hash[i] < target[i])
            return true;
        if (hash[i] > target[i])
            return false;
    }
    return true;  // Equal is also valid
}

/*
 * Mine a block (search for valid nonce)
 */
MiningResult SHA256Miner::mine(const Work& work, uint64_t nonce_start, uint64_t nonce_end) {
    MiningResult result;
    result.found = false;
    result.hashes_computed = 0;

    uint8_t block_header[80];
    memcpy(block_header, work.data.data(), std::min((size_t)80, work.data.size()));

    uint8_t hash[32];
    uint8_t target[32];
    memcpy(target, work.target.data(), std::min((size_t)32, work.target.size()));

    // Nonce is at bytes 76-79 in Bitcoin block header
    for (uint64_t nonce = nonce_start; nonce < nonce_end; nonce++) {
        // Update nonce in header (little-endian)
        block_header[76] = nonce & 0xFF;
        block_header[77] = (nonce >> 8) & 0xFF;
        block_header[78] = (nonce >> 16) & 0xFF;
        block_header[79] = (nonce >> 24) & 0xFF;

        // Compute double SHA-256
        double_sha256(block_header, 80, hash);

        result.hashes_computed++;

        // Check if hash meets target
        if (check_hash(hash, target)) {
            result.found = true;
            result.nonce = nonce;
            memcpy(result.hash, hash, 32);
            break;
        }

        // Check for cancellation every 1 million hashes
        if (result.hashes_computed % 1000000 == 0) {
            // Could add cancellation check here
        }
    }

    return result;
}

/*
 * Optimized mining with AVX2 (mines multiple nonces in parallel)
 */
MiningResult SHA256Miner::mine_avx2(const Work& work, uint64_t nonce_start, uint64_t nonce_end) {
    // AVX2 allows processing 8 nonces simultaneously
    // This is a simplified version - full implementation would be more complex

    MiningResult result;
    result.found = false;
    result.hashes_computed = 0;

    // Fall back to regular mining for now
    // Full AVX2 implementation would go here
    return mine(work, nonce_start, nonce_end);
}

/*
 * Get estimated hashrate for this CPU
 */
double SHA256Miner::estimate_hashrate() {
    // Benchmark for 1 second
    auto start = std::chrono::steady_clock::now();

    Work dummy_work;
    dummy_work.data.resize(80, 0);
    dummy_work.target.resize(32, 0xFF);

    auto result = mine(dummy_work, 0, 1000000);

    auto end = std::chrono::steady_clock::now();
    double elapsed = std::chrono::duration<double>(end - start).count();

    return result.hashes_computed / elapsed;
}

} // namespace minehub
