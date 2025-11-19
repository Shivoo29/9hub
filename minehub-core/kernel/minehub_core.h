/*
 * MineHub Core - Kernel Module Header
 *
 * Provides kernel-level hardware access for cryptocurrency mining
 * and resource lending with proper isolation and security.
 *
 * Copyright (C) 2025 MineHub
 * License: GPL v2
 */

#ifndef _MINEHUB_CORE_H
#define _MINEHUB_CORE_H

#include <linux/module.h>
#include <linux/kernel.h>
#include <linux/init.h>
#include <linux/fs.h>
#include <linux/cdev.h>
#include <linux/device.h>
#include <linux/slab.h>
#include <linux/uaccess.h>
#include <linux/sched.h>
#include <linux/cpumask.h>
#include <linux/cpu.h>
#include <linux/kthread.h>
#include <linux/smp.h>

/* Module information */
#define MINEHUB_VERSION "1.0.0"
#define MINEHUB_DEVICE_NAME "minehub"
#define MINEHUB_CLASS_NAME "minehub"

/* IOCTL commands */
#define MINEHUB_IOC_MAGIC 'M'
#define MINEHUB_ALLOCATE_CPU    _IOW(MINEHUB_IOC_MAGIC, 1, struct cpu_alloc_req)
#define MINEHUB_RELEASE_CPU     _IOW(MINEHUB_IOC_MAGIC, 2, int)
#define MINEHUB_ALLOCATE_GPU    _IOW(MINEHUB_IOC_MAGIC, 3, struct gpu_alloc_req)
#define MINEHUB_RELEASE_GPU     _IOW(MINEHUB_IOC_MAGIC, 4, int)
#define MINEHUB_GET_STATS       _IOR(MINEHUB_IOC_MAGIC, 5, struct resource_stats)
#define MINEHUB_SET_PRIORITY    _IOW(MINEHUB_IOC_MAGIC, 6, int)

/* CPU allocation request */
struct cpu_alloc_req {
    int num_cores;          /* Number of CPU cores to allocate */
    int *core_ids;          /* Specific core IDs (NULL for auto) */
    int priority;           /* Thread priority (-20 to 19) */
    unsigned long flags;    /* Allocation flags */
};

/* GPU allocation request */
struct gpu_alloc_req {
    int gpu_id;             /* GPU device ID */
    int percent;            /* Percentage of GPU to use (0-100) */
    unsigned long mem_limit;/* Memory limit in bytes */
    unsigned long flags;    /* Allocation flags */
};

/* Resource statistics */
struct resource_stats {
    int active_cpu_cores;
    int active_gpu_devices;
    unsigned long cpu_usage_ns;
    unsigned long gpu_usage_ns;
    unsigned long mem_allocated;
};

/* Allocation flags */
#define MINEHUB_FLAG_EXCLUSIVE  (1 << 0)  /* Exclusive core access */
#define MINEHUB_FLAG_REALTIME   (1 << 1)  /* Real-time priority */
#define MINEHUB_FLAG_ISOLATED   (1 << 2)  /* Isolated execution */

/* Internal structures */
struct minehub_cpu_alloc {
    struct list_head list;
    pid_t pid;
    cpumask_t mask;
    int priority;
    unsigned long alloc_time;
};

struct minehub_gpu_alloc {
    struct list_head list;
    pid_t pid;
    int gpu_id;
    int percent;
    unsigned long mem_limit;
    unsigned long alloc_time;
};

/* Global state */
struct minehub_state {
    dev_t dev_number;
    struct class *dev_class;
    struct cdev cdev;
    struct device *device;

    /* Resource tracking */
    struct list_head cpu_allocations;
    struct list_head gpu_allocations;
    spinlock_t lock;

    /* Statistics */
    atomic_t active_sessions;
    atomic64_t total_cpu_ns;
    atomic64_t total_gpu_ns;
};

/* Function declarations */

/* CPU management */
int minehub_allocate_cpu(struct cpu_alloc_req *req, pid_t pid);
int minehub_release_cpu(pid_t pid);
int minehub_pin_to_cores(struct task_struct *task, cpumask_t *mask);
int minehub_set_cpu_priority(struct task_struct *task, int priority);

/* GPU management */
int minehub_allocate_gpu(struct gpu_alloc_req *req, pid_t pid);
int minehub_release_gpu(pid_t pid, int gpu_id);

/* Resource accounting */
void minehub_update_stats(void);
void minehub_get_resource_stats(struct resource_stats *stats);

/* Security */
int minehub_check_permissions(void);
int minehub_sandbox_process(pid_t pid);

/* Cleanup */
void minehub_cleanup_allocations(pid_t pid);

#endif /* _MINEHUB_CORE_H */
