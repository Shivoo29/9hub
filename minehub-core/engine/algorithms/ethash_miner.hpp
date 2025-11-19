/*
 * MineHub Core - Ethash Miner Header
 *
 * Ethereum Ethash mining implementation.
 * Memory-hard proof-of-work algorithm.
 *
 * Copyright (C) 2025 MineHub
 */

#ifndef ETHASH_MINER_HPP
#define ETHASH_MINER_HPP

#include <cstdint>
#include <vector>
#include <string>

namespace minehub {

// Ethash constants
constexpr uint64_t ETHASH_EPOCH_LENGTH = 30000;
constexpr uint64_t ETHASH_MIX_BYTES = 128;
constexpr uint64_t ETHASH_HASH_BYTES = 64;
constexpr uint64_t ETHASH_DATASET_BYTES_INIT = 1073741824ULL; // 1GB
constexpr uint64_t ETHASH_DATASET_BYTES_GROWTH = 8388608ULL;  // 8MB
constexpr uint64_t ETHASH_CACHE_BYTES_INIT = 16777216ULL;     // 16MB
constexpr uint64_t ETHASH_CACHE_BYTES_GROWTH = 131072ULL;     // 128KB

// Ethash work
struct EthashWork {
    uint8_t header_hash[32];
    uint64_t block_number;
    uint8_t boundary[32];  // Difficulty target
    uint64_t nonce_start;
    uint64_t nonce_end;
};

// Ethash result
struct EthashResult {
    bool found;
    uint64_t nonce;
    uint8_t mix_hash[32];
    uint8_t result_hash[32];
    uint64_t hashes_computed;
};

// Ethash cache (for light client verification)
struct EthashCache {
    uint64_t epoch;
    uint64_t size;
    std::vector<uint8_t> data;
};

// Ethash DAG (full dataset for mining)
struct EthashDAG {
    uint64_t epoch;
    uint64_t size;
    std::vector<uint8_t> data;
};

class EthashMiner {
public:
    EthashMiner();
    ~EthashMiner();

    // Initialize for a specific epoch
    bool initialize_epoch(uint64_t block_number);

    // Mine with CPU
    EthashResult mine(const EthashWork& work);

    // Generate cache for epoch
    bool generate_cache(uint64_t epoch);

    // Generate full DAG for epoch
    bool generate_dag(uint64_t epoch);

    // Verify a solution
    bool verify(const uint8_t header_hash[32], uint64_t nonce,
                const uint8_t mix_hash[32], const uint8_t boundary[32]);

    // Get DAG size for epoch
    static uint64_t get_dag_size(uint64_t epoch);

    // Get cache size for epoch
    static uint64_t get_cache_size(uint64_t epoch);

    // Calculate epoch from block number
    static uint64_t get_epoch(uint64_t block_number) {
        return block_number / ETHASH_EPOCH_LENGTH;
    }

private:
    // Keccak-256 hash
    void keccak256(const uint8_t* input, size_t len, uint8_t output[32]);

    // Keccak-512 hash
    void keccak512(const uint8_t* input, size_t len, uint8_t output[64]);

    // Generate cache item
    void calc_cache_item(uint8_t* output, uint64_t cache_size, const uint8_t* cache, uint64_t index);

    // Generate DAG item
    void calc_dag_item(uint8_t* output, uint64_t index, const EthashCache& cache);

    // Hash function used in mining loop
    void hashimoto(const uint8_t header_hash[32], uint64_t nonce,
                   uint64_t full_size, const uint8_t* dataset,
                   uint8_t mix_hash[32], uint8_t result[32]);

    // Light hash (using cache instead of full DAG)
    void hashimoto_light(const uint8_t header_hash[32], uint64_t nonce,
                         const EthashCache& cache,
                         uint8_t mix_hash[32], uint8_t result[32]);

    EthashCache cache_;
    EthashDAG dag_;
    uint64_t current_epoch_;
};

} // namespace minehub

#endif // ETHASH_MINER_HPP
