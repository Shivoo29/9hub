import { PrismaClient, MiningRequest } from '@prisma/client';
import {
  NotFoundError,
  BadRequestError,
  ForbiddenError,
} from '../utils/errors';

const prisma = new PrismaClient();

export interface CreateMiningRequestData {
  communityId: string;
  cryptocurrency: string;
  requestedHashrate: bigint;
  durationMinutes: number;
}

export interface ListMiningRequestsParams {
  page?: number;
  limit?: number;
  status?: string;
}

export class MiningService {
  async createMiningRequest(
    userId: string,
    data: CreateMiningRequestData
  ): Promise<MiningRequest> {
    // Verify community exists
    const community = await prisma.community.findUnique({
      where: { id: data.communityId },
    });

    if (!community) {
      throw new NotFoundError('Community not found');
    }

    // Verify user is a member
    const membership = await prisma.communityMember.findUnique({
      where: {
        communityId_userId: {
          communityId: data.communityId,
          userId,
        },
      },
    });

    if (!membership) {
      throw new ForbiddenError('You must be a member of this community to request mining');
    }

    // Verify cryptocurrency matches community
    if (data.cryptocurrency !== community.cryptocurrency) {
      throw new BadRequestError(
        `This community only supports ${community.cryptocurrency} mining`
      );
    }

    // Create mining request
    const miningRequest = await prisma.miningRequest.create({
      data: {
        requesterId: userId,
        communityId: data.communityId,
        cryptocurrency: data.cryptocurrency,
        requestedHashrate: data.requestedHashrate,
        durationMinutes: data.durationMinutes,
        status: 'pending',
      },
      include: {
        requester: {
          select: {
            id: true,
            username: true,
            email: true,
          },
        },
        community: true,
      },
    });

    return miningRequest;
  }

  async getMiningRequests(
    userId: string,
    params: ListMiningRequestsParams = {}
  ): Promise<{
    requests: MiningRequest[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    const { page = 1, limit = 20, status } = params;
    const skip = (page - 1) * limit;

    const where: any = {
      requesterId: userId,
    };

    if (status) {
      where.status = status;
    }

    const [requests, total] = await Promise.all([
      prisma.miningRequest.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          community: {
            select: {
              id: true,
              name: true,
              cryptocurrency: true,
              commissionRate: true,
            },
          },
        },
      }),
      prisma.miningRequest.count({ where }),
    ]);

    return {
      requests,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getMiningRequest(id: string, userId: string): Promise<MiningRequest> {
    const request = await prisma.miningRequest.findUnique({
      where: { id },
      include: {
        requester: {
          select: {
            id: true,
            username: true,
            email: true,
          },
        },
        community: true,
      },
    });

    if (!request) {
      throw new NotFoundError('Mining request not found');
    }

    if (request.requesterId !== userId) {
      throw new ForbiddenError('You can only view your own mining requests');
    }

    return request;
  }

  async startMiningRequest(id: string, userId: string): Promise<MiningRequest> {
    const request = await prisma.miningRequest.findUnique({
      where: { id },
    });

    if (!request) {
      throw new NotFoundError('Mining request not found');
    }

    if (request.requesterId !== userId) {
      throw new ForbiddenError('You can only start your own mining requests');
    }

    if (request.status !== 'pending') {
      throw new BadRequestError(`Cannot start a ${request.status} mining request`);
    }

    // Update status to active and set start time
    return prisma.miningRequest.update({
      where: { id },
      data: {
        status: 'active',
        startedAt: new Date(),
      },
      include: {
        community: true,
      },
    });
  }

  async stopMiningRequest(id: string, userId: string): Promise<MiningRequest> {
    const request = await prisma.miningRequest.findUnique({
      where: { id },
    });

    if (!request) {
      throw new NotFoundError('Mining request not found');
    }

    if (request.requesterId !== userId) {
      throw new ForbiddenError('You can only stop your own mining requests');
    }

    if (request.status !== 'active') {
      throw new BadRequestError(`Cannot stop a ${request.status} mining request`);
    }

    // Update status to completed and set completion time
    return prisma.miningRequest.update({
      where: { id },
      data: {
        status: 'completed',
        completedAt: new Date(),
      },
      include: {
        community: true,
      },
    });
  }

  async getActiveMiningRequests(userId: string): Promise<MiningRequest[]> {
    return prisma.miningRequest.findMany({
      where: {
        requesterId: userId,
        status: 'active',
      },
      include: {
        community: {
          select: {
            id: true,
            name: true,
            cryptocurrency: true,
            commissionRate: true,
          },
        },
      },
      orderBy: { startedAt: 'desc' },
    });
  }
}

export default new MiningService();
