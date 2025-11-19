import { describe, it, expect, beforeAll, afterAll, beforeEach } from '@jest/globals';
import miningService from '../mining.service';
import {
  prisma,
  cleanupDatabase,
  createTestUser,
  createTestCommunity,
  createTestMiningRequest,
} from '../../__tests__/helpers/testUtils';
import { BadRequestError, NotFoundError, ForbiddenError } from '../../middleware/errorHandler';

describe('MiningService', () => {
  beforeAll(async () => {
    await prisma.$connect();
  });

  afterAll(async () => {
    await cleanupDatabase();
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    await cleanupDatabase();
  });

  describe('createMiningRequest', () => {
    it('should create a mining request', async () => {
      const owner = await createTestUser();
      const requester = await createTestUser();
      const community = await createTestCommunity(owner.id);

      // Join community first
      await prisma.communityMember.create({
        data: {
          userId: requester.id,
          communityId: community.id,
          role: 'member',
        },
      });

      const requestData = {
        communityId: community.id,
        cryptocurrency: 'BTC',
        requestedHashrate: BigInt('100000000'),
        durationMinutes: 120,
      };

      const request = await miningService.createMiningRequest(requester.id, requestData);

      expect(request.requesterId).toBe(requester.id);
      expect(request.communityId).toBe(community.id);
      expect(request.cryptocurrency).toBe(requestData.cryptocurrency);
      expect(request.requestedHashrate).toBe(requestData.requestedHashrate);
      expect(request.durationMinutes).toBe(requestData.durationMinutes);
      expect(request.status).toBe('pending');
    });

    it('should throw error if user is not community member', async () => {
      const owner = await createTestUser();
      const nonMember = await createTestUser();
      const community = await createTestCommunity(owner.id);

      await expect(
        miningService.createMiningRequest(nonMember.id, {
          communityId: community.id,
          cryptocurrency: 'BTC',
          requestedHashrate: BigInt('100000000'),
          durationMinutes: 120,
        })
      ).rejects.toThrow(ForbiddenError);
    });

    it('should throw error if community not found', async () => {
      const user = await createTestUser();

      await expect(
        miningService.createMiningRequest(user.id, {
          communityId: 'non-existent',
          cryptocurrency: 'BTC',
          requestedHashrate: BigInt('100000000'),
          durationMinutes: 120,
        })
      ).rejects.toThrow(NotFoundError);
    });

    it('should throw error if duration is invalid', async () => {
      const owner = await createTestUser();
      const community = await createTestCommunity(owner.id);

      await expect(
        miningService.createMiningRequest(owner.id, {
          communityId: community.id,
          cryptocurrency: 'BTC',
          requestedHashrate: BigInt('100000000'),
          durationMinutes: 10, // Too short
        })
      ).rejects.toThrow(BadRequestError);
    });

    it('should throw error if hashrate is zero', async () => {
      const owner = await createTestUser();
      const community = await createTestCommunity(owner.id);

      await expect(
        miningService.createMiningRequest(owner.id, {
          communityId: community.id,
          cryptocurrency: 'BTC',
          requestedHashrate: BigInt('0'),
          durationMinutes: 120,
        })
      ).rejects.toThrow(BadRequestError);
    });
  });

  describe('getMiningRequests', () => {
    it('should return user\'s mining requests', async () => {
      const owner = await createTestUser();
      const requester = await createTestUser();
      const community = await createTestCommunity(owner.id);

      await prisma.communityMember.create({
        data: {
          userId: requester.id,
          communityId: community.id,
          role: 'member',
        },
      });

      await createTestMiningRequest(requester.id, community.id);
      await createTestMiningRequest(requester.id, community.id);

      const result = await miningService.getMiningRequests(requester.id, {});

      expect(result.requests).toHaveLength(2);
      expect(result.total).toBe(2);
    });

    it('should filter by status', async () => {
      const owner = await createTestUser();
      const requester = await createTestUser();
      const community = await createTestCommunity(owner.id);

      await prisma.communityMember.create({
        data: {
          userId: requester.id,
          communityId: community.id,
          role: 'member',
        },
      });

      await createTestMiningRequest(requester.id, community.id, { status: 'pending' });
      await createTestMiningRequest(requester.id, community.id, { status: 'active' });
      await createTestMiningRequest(requester.id, community.id, { status: 'completed' });

      const result = await miningService.getMiningRequests(requester.id, {
        status: 'active',
      });

      expect(result.requests).toHaveLength(1);
      expect(result.requests[0].status).toBe('active');
    });

    it('should support pagination', async () => {
      const owner = await createTestUser();
      const requester = await createTestUser();
      const community = await createTestCommunity(owner.id);

      await prisma.communityMember.create({
        data: {
          userId: requester.id,
          communityId: community.id,
          role: 'member',
        },
      });

      for (let i = 0; i < 5; i++) {
        await createTestMiningRequest(requester.id, community.id);
      }

      const page1 = await miningService.getMiningRequests(requester.id, {
        limit: 2,
        offset: 0,
      });

      const page2 = await miningService.getMiningRequests(requester.id, {
        limit: 2,
        offset: 2,
      });

      expect(page1.requests).toHaveLength(2);
      expect(page2.requests).toHaveLength(2);
      expect(page1.total).toBe(5);
    });
  });

  describe('startMiningRequest', () => {
    it('should start a pending mining request', async () => {
      const owner = await createTestUser();
      const requester = await createTestUser();
      const community = await createTestCommunity(owner.id);

      await prisma.communityMember.create({
        data: {
          userId: requester.id,
          communityId: community.id,
          role: 'member',
        },
      });

      const request = await createTestMiningRequest(requester.id, community.id);

      const started = await miningService.startMiningRequest(request.id, requester.id);

      expect(started.status).toBe('active');
      expect(started.startedAt).not.toBeNull();
    });

    it('should throw error if request not found', async () => {
      const user = await createTestUser();

      await expect(
        miningService.startMiningRequest('non-existent', user.id)
      ).rejects.toThrow(NotFoundError);
    });

    it('should throw error if not request owner', async () => {
      const owner = await createTestUser();
      const requester = await createTestUser();
      const otherUser = await createTestUser();
      const community = await createTestCommunity(owner.id);

      await prisma.communityMember.create({
        data: {
          userId: requester.id,
          communityId: community.id,
          role: 'member',
        },
      });

      const request = await createTestMiningRequest(requester.id, community.id);

      await expect(
        miningService.startMiningRequest(request.id, otherUser.id)
      ).rejects.toThrow(ForbiddenError);
    });

    it('should throw error if request not pending', async () => {
      const owner = await createTestUser();
      const requester = await createTestUser();
      const community = await createTestCommunity(owner.id);

      await prisma.communityMember.create({
        data: {
          userId: requester.id,
          communityId: community.id,
          role: 'member',
        },
      });

      const request = await createTestMiningRequest(requester.id, community.id, {
        status: 'active',
      });

      await expect(
        miningService.startMiningRequest(request.id, requester.id)
      ).rejects.toThrow(BadRequestError);
    });
  });

  describe('stopMiningRequest', () => {
    it('should stop an active mining request', async () => {
      const owner = await createTestUser();
      const requester = await createTestUser();
      const community = await createTestCommunity(owner.id);

      await prisma.communityMember.create({
        data: {
          userId: requester.id,
          communityId: community.id,
          role: 'member',
        },
      });

      const request = await createTestMiningRequest(requester.id, community.id, {
        status: 'active',
        startedAt: new Date(),
      });

      const stopped = await miningService.stopMiningRequest(request.id, requester.id);

      expect(stopped.status).toBe('completed');
      expect(stopped.completedAt).not.toBeNull();
    });

    it('should throw error if request not active', async () => {
      const owner = await createTestUser();
      const requester = await createTestUser();
      const community = await createTestCommunity(owner.id);

      await prisma.communityMember.create({
        data: {
          userId: requester.id,
          communityId: community.id,
          role: 'member',
        },
      });

      const request = await createTestMiningRequest(requester.id, community.id, {
        status: 'pending',
      });

      await expect(
        miningService.stopMiningRequest(request.id, requester.id)
      ).rejects.toThrow(BadRequestError);
    });

    it('should throw error if not request owner', async () => {
      const owner = await createTestUser();
      const requester = await createTestUser();
      const otherUser = await createTestUser();
      const community = await createTestCommunity(owner.id);

      await prisma.communityMember.create({
        data: {
          userId: requester.id,
          communityId: community.id,
          role: 'member',
        },
      });

      const request = await createTestMiningRequest(requester.id, community.id, {
        status: 'active',
        startedAt: new Date(),
      });

      await expect(
        miningService.stopMiningRequest(request.id, otherUser.id)
      ).rejects.toThrow(ForbiddenError);
    });
  });

  describe('getActiveMiningRequests', () => {
    it('should return only active requests for user', async () => {
      const owner = await createTestUser();
      const requester = await createTestUser();
      const community = await createTestCommunity(owner.id);

      await prisma.communityMember.create({
        data: {
          userId: requester.id,
          communityId: community.id,
          role: 'member',
        },
      });

      await createTestMiningRequest(requester.id, community.id, { status: 'pending' });
      await createTestMiningRequest(requester.id, community.id, { status: 'active', startedAt: new Date() });
      await createTestMiningRequest(requester.id, community.id, { status: 'completed', startedAt: new Date(), completedAt: new Date() });

      const activeRequests = await miningService.getActiveMiningRequests(requester.id);

      expect(activeRequests).toHaveLength(1);
      expect(activeRequests[0].status).toBe('active');
    });

    it('should return empty array if no active requests', async () => {
      const user = await createTestUser();

      const activeRequests = await miningService.getActiveMiningRequests(user.id);

      expect(activeRequests).toHaveLength(0);
    });
  });
});
