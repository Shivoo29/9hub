import { describe, it, expect, beforeAll, afterAll, beforeEach } from '@jest/globals';
import communityService from '../community.service';
import {
  prisma,
  cleanupDatabase,
  createTestUser,
  createTestCommunity,
} from '../../__tests__/helpers/testUtils';
import { BadRequestError, NotFoundError, ForbiddenError } from '../../middleware/errorHandler';

describe('CommunityService', () => {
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

  describe('createCommunity', () => {
    it('should create a new community', async () => {
      const owner = await createTestUser();
      const communityData = {
        name: 'Bitcoin Miners United',
        description: 'A community for Bitcoin miners',
        cryptocurrency: 'BTC',
        commissionRate: 500,
      };

      const community = await communityService.createCommunity(owner.id, communityData);

      expect(community.name).toBe(communityData.name);
      expect(community.description).toBe(communityData.description);
      expect(community.cryptocurrency).toBe(communityData.cryptocurrency);
      expect(community.commissionRate).toBe(communityData.commissionRate);
      expect(community.ownerId).toBe(owner.id);
      expect(community.memberCount).toBe(1);
    });

    it('should add owner as a member with owner role', async () => {
      const owner = await createTestUser();
      const communityData = {
        name: 'Test Community',
        description: 'Test',
        cryptocurrency: 'BTC',
        commissionRate: 500,
      };

      const community = await communityService.createCommunity(owner.id, communityData);

      const membership = await prisma.communityMember.findUnique({
        where: {
          userId_communityId: {
            userId: owner.id,
            communityId: community.id,
          },
        },
      });

      expect(membership).not.toBeNull();
      expect(membership?.role).toBe('owner');
    });

    it('should throw error if commission rate is negative', async () => {
      const owner = await createTestUser();

      await expect(
        communityService.createCommunity(owner.id, {
          name: 'Test',
          description: 'Test',
          cryptocurrency: 'BTC',
          commissionRate: -100,
        })
      ).rejects.toThrow(BadRequestError);
    });
  });

  describe('getCommunities', () => {
    it('should return list of communities', async () => {
      const owner = await createTestUser();
      await createTestCommunity(owner.id, { name: 'Community 1' });
      await createTestCommunity(owner.id, { name: 'Community 2' });

      const result = await communityService.getCommunities({ limit: 10, offset: 0 });

      expect(result.communities).toHaveLength(2);
      expect(result.total).toBe(2);
    });

    it('should filter by cryptocurrency', async () => {
      const owner = await createTestUser();
      await createTestCommunity(owner.id, { cryptocurrency: 'BTC' });
      await createTestCommunity(owner.id, { cryptocurrency: 'ETH' });

      const result = await communityService.getCommunities({
        cryptocurrency: 'BTC',
        limit: 10,
        offset: 0,
      });

      expect(result.communities).toHaveLength(1);
      expect(result.communities[0].cryptocurrency).toBe('BTC');
    });

    it('should support pagination', async () => {
      const owner = await createTestUser();
      for (let i = 0; i < 5; i++) {
        await createTestCommunity(owner.id, { name: `Community ${i}` });
      }

      const page1 = await communityService.getCommunities({ limit: 2, offset: 0 });
      const page2 = await communityService.getCommunities({ limit: 2, offset: 2 });

      expect(page1.communities).toHaveLength(2);
      expect(page2.communities).toHaveLength(2);
      expect(page1.total).toBe(5);
      expect(page1.communities[0].id).not.toBe(page2.communities[0].id);
    });

    it('should search by name', async () => {
      const owner = await createTestUser();
      await createTestCommunity(owner.id, { name: 'Bitcoin Miners' });
      await createTestCommunity(owner.id, { name: 'Ethereum Stakers' });

      const result = await communityService.getCommunities({
        search: 'bitcoin',
        limit: 10,
        offset: 0,
      });

      expect(result.communities).toHaveLength(1);
      expect(result.communities[0].name).toContain('Bitcoin');
    });
  });

  describe('getCommunity', () => {
    it('should return community with members', async () => {
      const owner = await createTestUser();
      const community = await createTestCommunity(owner.id);

      const result = await communityService.getCommunity(community.id);

      expect(result.id).toBe(community.id);
      expect(result.members).toHaveLength(1);
      expect(result.members[0].userId).toBe(owner.id);
    });

    it('should throw error if community not found', async () => {
      await expect(
        communityService.getCommunity('non-existent-id')
      ).rejects.toThrow(NotFoundError);
    });
  });

  describe('updateCommunity', () => {
    it('should update community details', async () => {
      const owner = await createTestUser();
      const community = await createTestCommunity(owner.id);

      const updated = await communityService.updateCommunity(
        community.id,
        owner.id,
        {
          name: 'Updated Name',
          description: 'Updated Description',
        }
      );

      expect(updated.name).toBe('Updated Name');
      expect(updated.description).toBe('Updated Description');
    });

    it('should throw error if user is not owner', async () => {
      const owner = await createTestUser();
      const otherUser = await createTestUser();
      const community = await createTestCommunity(owner.id);

      await expect(
        communityService.updateCommunity(community.id, otherUser.id, {
          name: 'Hacked Name',
        })
      ).rejects.toThrow(ForbiddenError);
    });

    it('should not allow changing cryptocurrency', async () => {
      const owner = await createTestUser();
      const community = await createTestCommunity(owner.id, {
        cryptocurrency: 'BTC',
      });

      const updated = await communityService.updateCommunity(
        community.id,
        owner.id,
        {
          // @ts-ignore - Testing that cryptocurrency can't be changed
          cryptocurrency: 'ETH',
        }
      );

      expect(updated.cryptocurrency).toBe('BTC');
    });
  });

  describe('joinCommunity', () => {
    it('should add user as member', async () => {
      const owner = await createTestUser();
      const member = await createTestUser();
      const community = await createTestCommunity(owner.id);

      await communityService.joinCommunity(community.id, member.id);

      const membership = await prisma.communityMember.findUnique({
        where: {
          userId_communityId: {
            userId: member.id,
            communityId: community.id,
          },
        },
      });

      expect(membership).not.toBeNull();
      expect(membership?.role).toBe('member');
    });

    it('should increment member count', async () => {
      const owner = await createTestUser();
      const member = await createTestUser();
      const community = await createTestCommunity(owner.id);

      await communityService.joinCommunity(community.id, member.id);

      const updated = await prisma.community.findUnique({
        where: { id: community.id },
      });

      expect(updated?.memberCount).toBe(2);
    });

    it('should throw error if already a member', async () => {
      const owner = await createTestUser();
      const community = await createTestCommunity(owner.id);

      await expect(
        communityService.joinCommunity(community.id, owner.id)
      ).rejects.toThrow(BadRequestError);
    });
  });

  describe('leaveCommunity', () => {
    it('should remove user from community', async () => {
      const owner = await createTestUser();
      const member = await createTestUser();
      const community = await createTestCommunity(owner.id);
      await communityService.joinCommunity(community.id, member.id);

      await communityService.leaveCommunity(community.id, member.id);

      const membership = await prisma.communityMember.findUnique({
        where: {
          userId_communityId: {
            userId: member.id,
            communityId: community.id,
          },
        },
      });

      expect(membership).toBeNull();
    });

    it('should decrement member count', async () => {
      const owner = await createTestUser();
      const member = await createTestUser();
      const community = await createTestCommunity(owner.id);
      await communityService.joinCommunity(community.id, member.id);

      await communityService.leaveCommunity(community.id, member.id);

      const updated = await prisma.community.findUnique({
        where: { id: community.id },
      });

      expect(updated?.memberCount).toBe(1);
    });

    it('should prevent owner from leaving', async () => {
      const owner = await createTestUser();
      const community = await createTestCommunity(owner.id);

      await expect(
        communityService.leaveCommunity(community.id, owner.id)
      ).rejects.toThrow(BadRequestError);
    });

    it('should throw error if not a member', async () => {
      const owner = await createTestUser();
      const nonMember = await createTestUser();
      const community = await createTestCommunity(owner.id);

      await expect(
        communityService.leaveCommunity(community.id, nonMember.id)
      ).rejects.toThrow(NotFoundError);
    });
  });
});
