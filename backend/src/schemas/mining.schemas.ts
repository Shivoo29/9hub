import { z } from 'zod';

export const createMiningRequestSchema = z.object({
  communityId: z.string().uuid('Invalid community ID'),
  cryptocurrency: z.enum(['BTC', 'ETH', 'XMR', 'LTC', 'RVN']),
  requestedHashrate: z.number().positive('Hashrate must be positive'),
  durationMinutes: z.number().min(30, 'Minimum duration is 30 minutes').max(1440, 'Maximum duration is 24 hours'),
});

export const listMiningRequestsQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1).optional(),
  limit: z.coerce.number().min(1).max(100).default(20).optional(),
  status: z.enum(['pending', 'active', 'completed', 'failed', 'cancelled']).optional(),
});
