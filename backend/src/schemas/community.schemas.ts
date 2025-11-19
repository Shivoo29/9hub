import { z } from 'zod';

export const createCommunitySchema = z.object({
  name: z
    .string()
    .min(3, 'Name must be at least 3 characters')
    .max(50, 'Name must be less than 50 characters')
    .regex(/^[a-zA-Z0-9\s-]+$/, 'Name contains invalid characters'),
  description: z.string().max(500, 'Description too long').optional(),
  cryptocurrency: z.enum(['BTC', 'ETH', 'XMR', 'LTC', 'RVN'], {
    errorMap: () => ({ message: 'Invalid cryptocurrency' }),
  }),
  commissionRate: z
    .number()
    .min(0, 'Commission must be positive')
    .max(10000, 'Commission must be less than 100%'), // stored as basis points
  logoUrl: z.string().url().optional(),
});

export const updateCommunitySchema = z.object({
  name: z
    .string()
    .min(3, 'Name must be at least 3 characters')
    .max(50, 'Name must be less than 50 characters')
    .optional(),
  description: z.string().max(500, 'Description too long').optional(),
  commissionRate: z
    .number()
    .min(0, 'Commission must be positive')
    .max(10000, 'Commission must be less than 100%')
    .optional(),
  logoUrl: z.string().url().optional(),
});

export const listCommunitiesQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1).optional(),
  limit: z.coerce.number().min(1).max(100).default(20).optional(),
  cryptocurrency: z.enum(['BTC', 'ETH', 'XMR', 'LTC', 'RVN']).optional(),
  sortBy: z.enum(['members', 'created', 'hashrate', 'commission']).default('created').optional(),
  order: z.enum(['asc', 'desc']).default('desc').optional(),
  search: z.string().optional(),
});
