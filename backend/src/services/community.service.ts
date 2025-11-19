import { PrismaClient, Community } from '@prisma/client';
import {
  BadRequestError,
  NotFoundError,
  ForbiddenError,
  ConflictError,
} from '../utils/errors';

const prisma = new PrismaClient();

export interface CreateCommunityData {
  name: string;
  description?: string;
  cryptocurrency: string;
  commissionRate: number;
  logoUrl?: string;
}

export interface UpdateCommunityData {
  name?: string;
  description?: string;
  commissionRate?: number;
  logoUrl?: string;
}

export interface ListCommunitiesParams {
  page?: number;
  limit?: number;
  cryptocurrency?: string;
  sortBy?: 'members' | 'created' | 'hashrate' | 'commission';
  order?: 'asc' | 'desc';
  search?: string;
}

export class CommunityService {
  async create(ownerId: string, data: CreateCommunityData): Promise<Community> {
    // Create community
    const community = await prisma.community.create({
      data: {
        name: data.name,
        description: data.description,
        cryptocurrency: data.cryptocurrency,
        commissionRate: data.commissionRate,
        logoUrl: data.logoUrl,
        ownerId,
        memberCount: 1, // Owner is automatically a member
      },
    });

    // Add owner as a member with admin role
    await prisma.communityMember.create({
      data: {
        communityId: community.id,
        userId: ownerId,
        role: 'owner',
      },
    });

    return community;
  }

  async findAll(params: ListCommunitiesParams = {}): Promise<{
    communities: Community[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    const {
      page = 1,
      limit = 20,
      cryptocurrency,
      sortBy = 'created',
      order = 'desc',
      search,
    } = params;

    const skip = (page - 1) * limit;

    // Build where clause
    const where: any = {};
    if (cryptocurrency) {
      where.cryptocurrency = cryptocurrency;
    }
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    // Build orderBy clause
    let orderBy: any = {};
    switch (sortBy) {
      case 'members':
        orderBy = { memberCount: order };
        break;
      case 'hashrate':
        orderBy = { totalHashrate: order };
        break;
      case 'commission':
        orderBy = { commissionRate: order };
        break;
      default:
        orderBy = { createdAt: order };
    }

    const [communities, total] = await Promise.all([
      prisma.community.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        include: {
          owner: {
            select: {
              id: true,
              username: true,
              reputationScore: true,
            },
          },
        },
      }),
      prisma.community.count({ where }),
    ]);

    return {
      communities,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findById(id: string): Promise<Community> {
    const community = await prisma.community.findUnique({
      where: { id },
      include: {
        owner: {
          select: {
            id: true,
            username: true,
            reputationScore: true,
            email: true,
          },
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                reputationScore: true,
              },
            },
          },
          orderBy: {
            joinedAt: 'desc',
          },
        },
      },
    });

    if (!community) {
      throw new NotFoundError('Community not found');
    }

    return community;
  }

  async update(
    id: string,
    userId: string,
    data: UpdateCommunityData
  ): Promise<Community> {
    const community = await prisma.community.findUnique({
      where: { id },
    });

    if (!community) {
      throw new NotFoundError('Community not found');
    }

    if (community.ownerId !== userId) {
      throw new ForbiddenError('Only the owner can update this community');
    }

    return prisma.community.update({
      where: { id },
      data,
    });
  }

  async delete(id: string, userId: string): Promise<void> {
    const community = await prisma.community.findUnique({
      where: { id },
    });

    if (!community) {
      throw new NotFoundError('Community not found');
    }

    if (community.ownerId !== userId) {
      throw new ForbiddenError('Only the owner can delete this community');
    }

    await prisma.community.delete({
      where: { id },
    });
  }

  async join(communityId: string, userId: string): Promise<void> {
    const community = await prisma.community.findUnique({
      where: { id: communityId },
    });

    if (!community) {
      throw new NotFoundError('Community not found');
    }

    // Check if already a member
    const existingMember = await prisma.communityMember.findUnique({
      where: {
        communityId_userId: {
          communityId,
          userId,
        },
      },
    });

    if (existingMember) {
      throw new ConflictError('Already a member of this community');
    }

    // Add member
    await prisma.communityMember.create({
      data: {
        communityId,
        userId,
        role: 'member',
      },
    });

    // Update member count
    await prisma.community.update({
      where: { id: communityId },
      data: {
        memberCount: {
          increment: 1,
        },
      },
    });
  }

  async leave(communityId: string, userId: string): Promise<void> {
    const community = await prisma.community.findUnique({
      where: { id: communityId },
    });

    if (!community) {
      throw new NotFoundError('Community not found');
    }

    if (community.ownerId === userId) {
      throw new BadRequestError('Owner cannot leave the community. Transfer ownership or delete the community.');
    }

    const member = await prisma.communityMember.findUnique({
      where: {
        communityId_userId: {
          communityId,
          userId,
        },
      },
    });

    if (!member) {
      throw new BadRequestError('Not a member of this community');
    }

    // Remove member
    await prisma.communityMember.delete({
      where: {
        id: member.id,
      },
    });

    // Update member count
    await prisma.community.update({
      where: { id: communityId },
      data: {
        memberCount: {
          decrement: 1,
        },
      },
    });
  }

  async getMembers(communityId: string): Promise<any[]> {
    const community = await prisma.community.findUnique({
      where: { id: communityId },
    });

    if (!community) {
      throw new NotFoundError('Community not found');
    }

    const members = await prisma.communityMember.findMany({
      where: { communityId },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            email: true,
            reputationScore: true,
          },
        },
      },
      orderBy: {
        joinedAt: 'desc',
      },
    });

    return members;
  }

  async getStats(communityId: string): Promise<any> {
    const community = await prisma.community.findUnique({
      where: { id: communityId },
      include: {
        members: {
          select: {
            totalEarned: true,
            totalContributedHours: true,
          },
        },
        miningRequests: {
          where: {
            status: 'completed',
          },
          select: {
            totalMined: true,
            commissionPaid: true,
          },
        },
      },
    });

    if (!community) {
      throw new NotFoundError('Community not found');
    }

    const totalEarned = community.members.reduce(
      (sum, m) => sum + Number(m.totalEarned),
      0
    );

    const totalHours = community.members.reduce(
      (sum, m) => sum + Number(m.totalContributedHours),
      0
    );

    const totalMined = community.miningRequests.reduce(
      (sum, r) => sum + Number(r.totalMined),
      0
    );

    const totalCommission = community.miningRequests.reduce(
      (sum, r) => sum + Number(r.commissionPaid),
      0
    );

    return {
      memberCount: community.memberCount,
      totalHashrate: community.totalHashrate.toString(),
      totalEarned,
      totalHours,
      totalMined,
      totalCommission,
      averageCommissionRate: Number(community.commissionRate),
    };
  }
}

export default new CommunityService();
