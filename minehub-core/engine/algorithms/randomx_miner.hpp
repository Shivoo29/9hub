/*
 * MineHub Core - RandomX Miner Header
 *
 * Monero RandomX mining implementation.
 * CPU-optimized proof-of-work algorithm.
 *
 * Copyright (C) 2025 MineHub
 */

#ifndef RANDOMX_MINER_HPP
#define RANDOMX_MINER_HPP

#include <cstdint>
#include <vector>
#include <string>
#include <memory>

namespace minehub {

// RandomX flags
enum RandomXFlags {
    RANDOMX_FLAG_DEFAULT = 0,
    RANDOMX_FLAG_LARGE_PAGES = 1,
    RANDOMX_FLAG_HARD_AES = 2,
    RANDOMX_FLAG_FULL_MEM = 4,
    RANDOMX_FLAG_JIT = 8,
    RANDOMX_FLAG_SECURE = 16,
    RANDOMX_FLAG_ARGON2_SSSE3 = 32,
    RANDOMX_FLAG_ARGON2_AVX2 = 64
};

// RandomX constants
constexpr size_t RANDOMX_HASH_SIZE = 32;
constexpr size_t RANDOMX_DATASET_ITEM_SIZE = 64;
constexpr uint32_t RANDOMX_DATASET_EXTRA_ITEMS = 33554368;
constexpr size_t RANDOMX_ARGON_MEMORY = 262144;
constexpr uint32_t RANDOMX_ARGON_ITERATIONS = 3;
constexpr uint32_t RANDOMX_ARGON_LANES = 1;
constexpr uint32_t RANDOMX_CACHE_ACCESSES = 8;
constexpr uint32_t RANDOMX_SUPERSCALAR_LATENCY = 170;
constexpr uint64_t RANDOMX_DATASET_BASE_SIZE = 2147483648ULL;  // 2 GB
constexpr uint64_t RANDOMX_DATASET_EXTRA_SIZE = 33554368ULL;

// RandomX work
struct RandomXWork {
    uint8_t blob[128];      // Mining blob (block template)
    size_t blob_size;
    uint8_t target[32];     // Difficulty target
    uint64_t nonce_offset;  // Offset of nonce in blob
    uint64_t nonce_start;
    uint64_t nonce_end;
};

// RandomX result
struct RandomXResult {
    bool found;
    uint64_t nonce;
    uint8_t hash[RANDOMX_HASH_SIZE];
    uint64_t hashes_computed;
};

// Forward declarations for RandomX internal structures
struct RandomXCache;
struct RandomXDataset;
struct RandomXVM;

class RandomXMiner {
public:
    RandomXMiner();
    ~RandomXMiner();

    // Initialize with seed (block hash)
    bool initialize(const uint8_t seed[32], uint32_t flags = RANDOMX_FLAG_DEFAULT);

    // Mine with CPU
    RandomXResult mine(const RandomXWork& work, int num_threads = 1);

    // Calculate hash (single)
    void calculate_hash(const uint8_t* input, size_t size, uint8_t output[RANDOMX_HASH_SIZE]);

    // Get recommended flags for this CPU
    static uint32_t get_recommended_flags();

    // Check if CPU supports large pages
    static bool supports_large_pages();

    // Check if CPU supports hardware AES
    static bool supports_hard_aes();

private:
    // Allocate cache
    bool allocate_cache(uint32_t flags);

    // Initialize cache with seed
    void init_cache(const uint8_t seed[32]);

    // Allocate dataset
    bool allocate_dataset(uint32_t flags);

    // Initialize dataset from cache
    void init_dataset(uint64_t start_item, uint64_t item_count);

    // Create VM
    bool create_vm(uint32_t flags);

    // Destroy VM
    void destroy_vm();

    // Internal mining function
    void mine_thread(const RandomXWork& work, RandomXResult& result,
                    uint64_t nonce_start, uint64_t nonce_end);

    std::unique_ptr<RandomXCache> cache_;
    std::unique_ptr<RandomXDataset> dataset_;
    std::unique_ptr<RandomXVM> vm_;

    uint32_t flags_;
    bool initialized_;
};

// RandomX cache structure
struct RandomXCache {
    uint8_t* memory;
    size_t size;
};

// RandomX dataset structure
struct RandomXDataset {
    uint8_t* memory;
    uint64_t item_count;
};

// RandomX VM structure (simplified)
struct RandomXVM {
    // Register file
    uint64_t reg_r[8];
    double reg_f[4];
    double reg_e[4];
    double reg_a[4];

    // Memory
    uint8_t* scratchpad;
    size_t scratchpad_size;

    // Program
    uint8_t* program;
    size_t program_size;

    // Data
    const RandomXDataset* dataset;
    const RandomXCache* cache;
};

} // namespace minehub

#endif // RANDOMX_MINER_HPP
