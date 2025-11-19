/*
 * MineHub Core - SHA-256 Miner Header
 *
 * Bitcoin SHA-256 mining implementation.
 *
 * Copyright (C) 2025 MineHub
 */

#ifndef SHA256_MINER_HPP
#define SHA256_MINER_HPP

#include <cstdint>
#include <vector>
#include <chrono>

namespace minehub {

// Mining work
struct Work {
    std::vector<uint8_t> data;    // Block header (80 bytes for Bitcoin)
    std::vector<uint8_t> target;  // Difficulty target (32 bytes)
    uint64_t nonce_start;
    uint64_t nonce_end;
    std::string job_id;
};

// Mining result
struct MiningResult {
    bool found;
    uint64_t nonce;
    uint8_t hash[32];
    uint64_t hashes_computed;
};

class SHA256Miner {
public:
    SHA256Miner();
    ~SHA256Miner();

    // Mine a block
    MiningResult mine(const Work& work, uint64_t nonce_start, uint64_t nonce_end);

    // Mine with AVX2 optimization
    MiningResult mine_avx2(const Work& work, uint64_t nonce_start, uint64_t nonce_end);

    // Estimate hashrate
    double estimate_hashrate();

private:
    // SHA-256 transform
    void sha256_transform(uint32_t state[8], const uint8_t block[64]);

    // Double SHA-256 (Bitcoin's hash function)
    void double_sha256(const uint8_t* input, size_t len, uint8_t output[32]);

    // Check if hash meets target
    bool check_hash(const uint8_t hash[32], const uint8_t target[32]);
};

} // namespace minehub

#endif // SHA256_MINER_HPP
