/*
 * MineHub Core - Main Kernel Module
 *
 * Provides kernel-level hardware access for cryptocurrency mining
 * and resource lending with proper isolation and security.
 *
 * Copyright (C) 2025 MineHub
 * License: GPL v2
 */

#include "minehub_core.h"

MODULE_LICENSE("GPL");
MODULE_AUTHOR("MineHub Team");
MODULE_DESCRIPTION("Kernel-level cryptocurrency mining and resource management");
MODULE_VERSION(MINEHUB_VERSION);

/* Global state */
static struct minehub_state *mh_state;

/* File operations forward declarations */
static int minehub_open(struct inode *inode, struct file *file);
static int minehub_release(struct inode *inode, struct file *file);
static long minehub_ioctl(struct file *file, unsigned int cmd, unsigned long arg);

static struct file_operations minehub_fops = {
    .owner = THIS_MODULE,
    .open = minehub_open,
    .release = minehub_release,
    .unlocked_ioctl = minehub_ioctl,
};

/*
 * Device open handler
 */
static int minehub_open(struct inode *inode, struct file *file)
{
    pr_info("minehub: device opened by PID %d\n", current->pid);

    /* Check permissions - must be root or have CAP_SYS_ADMIN */
    if (!capable(CAP_SYS_ADMIN)) {
        pr_warn("minehub: permission denied for PID %d\n", current->pid);
        return -EPERM;
    }

    atomic_inc(&mh_state->active_sessions);
    return 0;
}

/*
 * Device release handler
 */
static int minehub_release(struct inode *inode, struct file *file)
{
    pr_info("minehub: device closed by PID %d\n", current->pid);

    /* Cleanup any resources allocated by this process */
    minehub_cleanup_allocations(current->pid);

    atomic_dec(&mh_state->active_sessions);
    return 0;
}

/*
 * IOCTL handler
 */
static long minehub_ioctl(struct file *file, unsigned int cmd, unsigned long arg)
{
    int ret = 0;
    struct cpu_alloc_req cpu_req;
    struct gpu_alloc_req gpu_req;
    struct resource_stats stats;

    switch (cmd) {
    case MINEHUB_ALLOCATE_CPU:
        if (copy_from_user(&cpu_req, (void __user *)arg, sizeof(cpu_req)))
            return -EFAULT;

        ret = minehub_allocate_cpu(&cpu_req, current->pid);
        if (ret == 0) {
            pr_info("minehub: allocated %d CPU cores for PID %d\n",
                    cpu_req.num_cores, current->pid);
        }
        break;

    case MINEHUB_RELEASE_CPU:
        ret = minehub_release_cpu(current->pid);
        pr_info("minehub: released CPU cores for PID %d\n", current->pid);
        break;

    case MINEHUB_ALLOCATE_GPU:
        if (copy_from_user(&gpu_req, (void __user *)arg, sizeof(gpu_req)))
            return -EFAULT;

        ret = minehub_allocate_gpu(&gpu_req, current->pid);
        if (ret == 0) {
            pr_info("minehub: allocated GPU %d (%d%%) for PID %d\n",
                    gpu_req.gpu_id, gpu_req.percent, current->pid);
        }
        break;

    case MINEHUB_RELEASE_GPU:
        ret = minehub_release_gpu(current->pid, (int)arg);
        pr_info("minehub: released GPU for PID %d\n", current->pid);
        break;

    case MINEHUB_GET_STATS:
        minehub_get_resource_stats(&stats);
        if (copy_to_user((void __user *)arg, &stats, sizeof(stats)))
            return -EFAULT;
        break;

    case MINEHUB_SET_PRIORITY:
        ret = minehub_set_cpu_priority(current, (int)arg);
        break;

    default:
        pr_warn("minehub: invalid ioctl command: %u\n", cmd);
        return -EINVAL;
    }

    return ret;
}

/*
 * Allocate CPU cores
 */
int minehub_allocate_cpu(struct cpu_alloc_req *req, pid_t pid)
{
    struct minehub_cpu_alloc *alloc;
    unsigned long flags;
    int i;

    if (req->num_cores < 1 || req->num_cores > num_online_cpus()) {
        pr_err("minehub: invalid number of cores: %d\n", req->num_cores);
        return -EINVAL;
    }

    /* Allocate tracking structure */
    alloc = kzalloc(sizeof(*alloc), GFP_KERNEL);
    if (!alloc)
        return -ENOMEM;

    alloc->pid = pid;
    alloc->priority = req->priority;
    alloc->alloc_time = jiffies;

    /* Set up CPU mask */
    cpumask_clear(&alloc->mask);

    if (req->core_ids) {
        /* Use specified cores */
        for (i = 0; i < req->num_cores; i++) {
            if (req->core_ids[i] >= num_online_cpus()) {
                kfree(alloc);
                return -EINVAL;
            }
            cpumask_set_cpu(req->core_ids[i], &alloc->mask);
        }
    } else {
        /* Auto-select cores */
        for (i = 0; i < req->num_cores && i < num_online_cpus(); i++) {
            cpumask_set_cpu(i, &alloc->mask);
        }
    }

    /* Pin process to cores */
    ret = minehub_pin_to_cores(current, &alloc->mask);
    if (ret != 0) {
        kfree(alloc);
        return ret;
    }

    /* Set priority if requested */
    if (req->priority != 0) {
        minehub_set_cpu_priority(current, req->priority);
    }

    /* Add to allocations list */
    spin_lock_irqsave(&mh_state->lock, flags);
    list_add(&alloc->list, &mh_state->cpu_allocations);
    spin_unlock_irqrestore(&mh_state->lock, flags);

    return 0;
}

/*
 * Release CPU cores
 */
int minehub_release_cpu(pid_t pid)
{
    struct minehub_cpu_alloc *alloc, *tmp;
    unsigned long flags;
    int found = 0;

    spin_lock_irqsave(&mh_state->lock, flags);

    list_for_each_entry_safe(alloc, tmp, &mh_state->cpu_allocations, list) {
        if (alloc->pid == pid) {
            list_del(&alloc->list);
            kfree(alloc);
            found = 1;
        }
    }

    spin_unlock_irqrestore(&mh_state->lock, flags);

    return found ? 0 : -ENOENT;
}

/*
 * Pin process to CPU cores
 */
int minehub_pin_to_cores(struct task_struct *task, cpumask_t *mask)
{
    int ret;

    ret = set_cpus_allowed_ptr(task, mask);
    if (ret != 0) {
        pr_err("minehub: failed to pin task to cores: %d\n", ret);
        return ret;
    }

    return 0;
}

/*
 * Set CPU priority
 */
int minehub_set_cpu_priority(struct task_struct *task, int priority)
{
    struct sched_param param;

    /* Clamp priority to valid range */
    if (priority < -20)
        priority = -20;
    if (priority > 19)
        priority = 19;

    param.sched_priority = 0;

    /* Set nice value */
    set_user_nice(task, priority);

    pr_debug("minehub: set priority %d for PID %d\n", priority, task->pid);
    return 0;
}

/*
 * Allocate GPU resources
 */
int minehub_allocate_gpu(struct gpu_alloc_req *req, pid_t pid)
{
    struct minehub_gpu_alloc *alloc;
    unsigned long flags;

    if (req->percent < 1 || req->percent > 100) {
        pr_err("minehub: invalid GPU percentage: %d\n", req->percent);
        return -EINVAL;
    }

    /* Allocate tracking structure */
    alloc = kzalloc(sizeof(*alloc), GFP_KERNEL);
    if (!alloc)
        return -ENOMEM;

    alloc->pid = pid;
    alloc->gpu_id = req->gpu_id;
    alloc->percent = req->percent;
    alloc->mem_limit = req->mem_limit;
    alloc->alloc_time = jiffies;

    /* Add to allocations list */
    spin_lock_irqsave(&mh_state->lock, flags);
    list_add(&alloc->list, &mh_state->gpu_allocations);
    spin_unlock_irqrestore(&mh_state->lock, flags);

    pr_info("minehub: allocated GPU %d at %d%% for PID %d\n",
            req->gpu_id, req->percent, pid);

    return 0;
}

/*
 * Release GPU resources
 */
int minehub_release_gpu(pid_t pid, int gpu_id)
{
    struct minehub_gpu_alloc *alloc, *tmp;
    unsigned long flags;
    int found = 0;

    spin_lock_irqsave(&mh_state->lock, flags);

    list_for_each_entry_safe(alloc, tmp, &mh_state->gpu_allocations, list) {
        if (alloc->pid == pid && (gpu_id < 0 || alloc->gpu_id == gpu_id)) {
            list_del(&alloc->list);
            kfree(alloc);
            found = 1;
        }
    }

    spin_unlock_irqrestore(&mh_state->lock, flags);

    return found ? 0 : -ENOENT;
}

/*
 * Get resource statistics
 */
void minehub_get_resource_stats(struct resource_stats *stats)
{
    struct minehub_cpu_alloc *cpu_alloc;
    struct minehub_gpu_alloc *gpu_alloc;
    unsigned long flags;

    memset(stats, 0, sizeof(*stats));

    spin_lock_irqsave(&mh_state->lock, flags);

    /* Count active allocations */
    list_for_each_entry(cpu_alloc, &mh_state->cpu_allocations, list) {
        stats->active_cpu_cores++;
    }

    list_for_each_entry(gpu_alloc, &mh_state->gpu_allocations, list) {
        stats->active_gpu_devices++;
    }

    spin_unlock_irqrestore(&mh_state->lock, flags);

    stats->cpu_usage_ns = atomic64_read(&mh_state->total_cpu_ns);
    stats->gpu_usage_ns = atomic64_read(&mh_state->total_gpu_ns);
}

/*
 * Cleanup allocations for a process
 */
void minehub_cleanup_allocations(pid_t pid)
{
    minehub_release_cpu(pid);
    minehub_release_gpu(pid, -1);  /* Release all GPUs */
}

/*
 * Module initialization
 */
static int __init minehub_init(void)
{
    int ret;

    pr_info("minehub: initializing version %s\n", MINEHUB_VERSION);

    /* Allocate global state */
    mh_state = kzalloc(sizeof(*mh_state), GFP_KERNEL);
    if (!mh_state)
        return -ENOMEM;

    /* Initialize state */
    INIT_LIST_HEAD(&mh_state->cpu_allocations);
    INIT_LIST_HEAD(&mh_state->gpu_allocations);
    spin_lock_init(&mh_state->lock);
    atomic_set(&mh_state->active_sessions, 0);
    atomic64_set(&mh_state->total_cpu_ns, 0);
    atomic64_set(&mh_state->total_gpu_ns, 0);

    /* Allocate device number */
    ret = alloc_chrdev_region(&mh_state->dev_number, 0, 1, MINEHUB_DEVICE_NAME);
    if (ret < 0) {
        pr_err("minehub: failed to allocate device number: %d\n", ret);
        goto err_state;
    }

    /* Create device class */
    mh_state->dev_class = class_create(THIS_MODULE, MINEHUB_CLASS_NAME);
    if (IS_ERR(mh_state->dev_class)) {
        ret = PTR_ERR(mh_state->dev_class);
        pr_err("minehub: failed to create class: %d\n", ret);
        goto err_chrdev;
    }

    /* Initialize cdev */
    cdev_init(&mh_state->cdev, &minehub_fops);
    mh_state->cdev.owner = THIS_MODULE;

    /* Add cdev to system */
    ret = cdev_add(&mh_state->cdev, mh_state->dev_number, 1);
    if (ret < 0) {
        pr_err("minehub: failed to add cdev: %d\n", ret);
        goto err_class;
    }

    /* Create device */
    mh_state->device = device_create(mh_state->dev_class, NULL,
                                     mh_state->dev_number, NULL,
                                     MINEHUB_DEVICE_NAME);
    if (IS_ERR(mh_state->device)) {
        ret = PTR_ERR(mh_state->device);
        pr_err("minehub: failed to create device: %d\n", ret);
        goto err_cdev;
    }

    pr_info("minehub: module loaded successfully\n");
    pr_info("minehub: device created at /dev/%s\n", MINEHUB_DEVICE_NAME);
    pr_info("minehub: %d CPU cores available\n", num_online_cpus());

    return 0;

err_cdev:
    cdev_del(&mh_state->cdev);
err_class:
    class_destroy(mh_state->dev_class);
err_chrdev:
    unregister_chrdev_region(mh_state->dev_number, 1);
err_state:
    kfree(mh_state);
    return ret;
}

/*
 * Module cleanup
 */
static void __exit minehub_exit(void)
{
    struct minehub_cpu_alloc *cpu_alloc, *cpu_tmp;
    struct minehub_gpu_alloc *gpu_alloc, *gpu_tmp;

    pr_info("minehub: unloading module\n");

    /* Free all allocations */
    list_for_each_entry_safe(cpu_alloc, cpu_tmp, &mh_state->cpu_allocations, list) {
        list_del(&cpu_alloc->list);
        kfree(cpu_alloc);
    }

    list_for_each_entry_safe(gpu_alloc, gpu_tmp, &mh_state->gpu_allocations, list) {
        list_del(&gpu_alloc->list);
        kfree(gpu_alloc);
    }

    /* Remove device */
    device_destroy(mh_state->dev_class, mh_state->dev_number);
    cdev_del(&mh_state->cdev);
    class_destroy(mh_state->dev_class);
    unregister_chrdev_region(mh_state->dev_number, 1);

    kfree(mh_state);

    pr_info("minehub: module unloaded\n");
}

module_init(minehub_init);
module_exit(minehub_exit);
