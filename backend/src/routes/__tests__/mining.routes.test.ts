import { describe, it, expect, beforeAll, afterAll, beforeEach } from '@jest/globals';
import { makeRequest } from '../../__tests__/helpers/testServer';
import {
  prisma,
  cleanupDatabase,
  createTestUser,
  createTestCommunity,
  generateTestTokens,
} from '../../__tests__/helpers/testUtils';
import bcrypt from 'bcrypt';

describe('Mining API Endpoints', () => {
  const API_PREFIX = '/api/v1/mining';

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

  describe('POST /', () => {
    it('should create a mining request', async () => {
      const password = 'TestPassword123!';
      const owner = await createTestUser({
        passwordHash: await bcrypt.hash(password, 10),
      });
      const requester = await createTestUser({
        passwordHash: await bcrypt.hash(password, 10),
      });
      const community = await createTestCommunity(owner.id);

      // Join community
      await prisma.communityMember.create({
        data: {
          userId: requester.id,
          communityId: community.id,
          role: 'member',
        },
      });

      const { accessToken } = generateTestTokens(requester.id, requester.email);

      const requestData = {
        communityId: community.id,
        cryptocurrency: 'BTC',
        requestedHashrate: '100000000',
        durationMinutes: 120,
      };

      const response = await makeRequest()
        .post(API_PREFIX)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(requestData)
        .expect(201);

      expect(response.body.status).toBe('success');
      expect(response.body.data.request.requesterId).toBe(requester.id);
      expect(response.body.data.request.communityId).toBe(community.id);
      expect(response.body.data.request.status).toBe('pending');
    });

    it('should return 401 without authentication', async () => {
      const response = await makeRequest()
        .post(API_PREFIX)
        .send({
          communityId: 'some-id',
          cryptocurrency: 'BTC',
          requestedHashrate: '100000000',
          durationMinutes: 120,
        })
        .expect(401);

      expect(response.body.status).toBe('error');
    });

    it('should return 400 for invalid data', async () => {
      const user = await createTestUser({
        passwordHash: await bcrypt.hash('TestPassword123!', 10),
      });
      const { accessToken } = generateTestTokens(user.id, user.email);

      const response = await makeRequest()
        .post(API_PREFIX)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          communityId: 'some-id',
          cryptocurrency: 'BTC',
          requestedHashrate: '0', // Invalid: zero hashrate
          durationMinutes: 120,
        })
        .expect(400);

      expect(response.body.status).toBe('error');
    });

    it('should return 403 if not a community member', async () => {
      const owner = await createTestUser({
        passwordHash: await bcrypt.hash('TestPassword123!', 10),
      });
      const nonMember = await createTestUser({
        passwordHash: await bcrypt.hash('TestPassword123!', 10),
      });
      const community = await createTestCommunity(owner.id);

      const { accessToken } = generateTestTokens(nonMember.id, nonMember.email);

      const response = await makeRequest()
        .post(API_PREFIX)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          communityId: community.id,
          cryptocurrency: 'BTC',
          requestedHashrate: '100000000',
          durationMinutes: 120,
        })
        .expect(403);

      expect(response.body.status).toBe('error');
    });
  });

  describe('GET /', () => {
    it('should return user\'s mining requests', async () => {
      const owner = await createTestUser({
        passwordHash: await bcrypt.hash('TestPassword123!', 10),
      });
      const requester = await createTestUser({
        passwordHash: await bcrypt.hash('TestPassword123!', 10),
      });
      const community = await createTestCommunity(owner.id);

      await prisma.communityMember.create({
        data: {
          userId: requester.id,
          communityId: community.id,
          role: 'member',
        },
      });

      // Create mining requests
      await prisma.miningRequest.createMany({
        data: [
          {
            requesterId: requester.id,
            communityId: community.id,
            cryptocurrency: 'BTC',
            requestedHashrate: BigInt('100000000'),
            durationMinutes: 120,
            status: 'pending',
          },
          {
            requesterId: requester.id,
            communityId: community.id,
            cryptocurrency: 'BTC',
            requestedHashrate: BigInt('200000000'),
            durationMinutes: 60,
            status: 'active',
            startedAt: new Date(),
          },
        ],
      });

      const { accessToken } = generateTestTokens(requester.id, requester.email);

      const response = await makeRequest()
        .get(API_PREFIX)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body.status).toBe('success');
      expect(response.body.data.requests).toHaveLength(2);
      expect(response.body.data.total).toBe(2);
    });

    it('should filter by status', async () => {
      const owner = await createTestUser({
        passwordHash: await bcrypt.hash('TestPassword123!', 10),
      });
      const requester = await createTestUser({
        passwordHash: await bcrypt.hash('TestPassword123!', 10),
      });
      const community = await createTestCommunity(owner.id);

      await prisma.communityMember.create({
        data: {
          userId: requester.id,
          communityId: community.id,
          role: 'member',
        },
      });

      await prisma.miningRequest.createMany({
        data: [
          {
            requesterId: requester.id,
            communityId: community.id,
            cryptocurrency: 'BTC',
            requestedHashrate: BigInt('100000000'),
            durationMinutes: 120,
            status: 'pending',
          },
          {
            requesterId: requester.id,
            communityId: community.id,
            cryptocurrency: 'BTC',
            requestedHashrate: BigInt('200000000'),
            durationMinutes: 60,
            status: 'active',
            startedAt: new Date(),
          },
        ],
      });

      const { accessToken } = generateTestTokens(requester.id, requester.email);

      const response = await makeRequest()
        .get(`${API_PREFIX}?status=active`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body.data.requests).toHaveLength(1);
      expect(response.body.data.requests[0].status).toBe('active');
    });

    it('should return 401 without authentication', async () => {
      const response = await makeRequest()
        .get(API_PREFIX)
        .expect(401);

      expect(response.body.status).toBe('error');
    });
  });

  describe('POST /:id/start', () => {
    it('should start a pending mining request', async () => {
      const owner = await createTestUser({
        passwordHash: await bcrypt.hash('TestPassword123!', 10),
      });
      const requester = await createTestUser({
        passwordHash: await bcrypt.hash('TestPassword123!', 10),
      });
      const community = await createTestCommunity(owner.id);

      await prisma.communityMember.create({
        data: {
          userId: requester.id,
          communityId: community.id,
          role: 'member',
        },
      });

      const request = await prisma.miningRequest.create({
        data: {
          requesterId: requester.id,
          communityId: community.id,
          cryptocurrency: 'BTC',
          requestedHashrate: BigInt('100000000'),
          durationMinutes: 120,
          status: 'pending',
        },
      });

      const { accessToken } = generateTestTokens(requester.id, requester.email);

      const response = await makeRequest()
        .post(`${API_PREFIX}/${request.id}/start`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body.status).toBe('success');
      expect(response.body.data.request.status).toBe('active');
      expect(response.body.data.request.startedAt).not.toBeNull();
    });

    it('should return 404 for non-existent request', async () => {
      const user = await createTestUser({
        passwordHash: await bcrypt.hash('TestPassword123!', 10),
      });
      const { accessToken } = generateTestTokens(user.id, user.email);

      const response = await makeRequest()
        .post(`${API_PREFIX}/non-existent-id/start`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(404);

      expect(response.body.status).toBe('error');
    });

    it('should return 403 if not request owner', async () => {
      const owner = await createTestUser({
        passwordHash: await bcrypt.hash('TestPassword123!', 10),
      });
      const requester = await createTestUser({
        passwordHash: await bcrypt.hash('TestPassword123!', 10),
      });
      const otherUser = await createTestUser({
        passwordHash: await bcrypt.hash('TestPassword123!', 10),
      });
      const community = await createTestCommunity(owner.id);

      await prisma.communityMember.create({
        data: {
          userId: requester.id,
          communityId: community.id,
          role: 'member',
        },
      });

      const request = await prisma.miningRequest.create({
        data: {
          requesterId: requester.id,
          communityId: community.id,
          cryptocurrency: 'BTC',
          requestedHashrate: BigInt('100000000'),
          durationMinutes: 120,
          status: 'pending',
        },
      });

      const { accessToken } = generateTestTokens(otherUser.id, otherUser.email);

      const response = await makeRequest()
        .post(`${API_PREFIX}/${request.id}/start`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(403);

      expect(response.body.status).toBe('error');
    });
  });

  describe('POST /:id/stop', () => {
    it('should stop an active mining request', async () => {
      const owner = await createTestUser({
        passwordHash: await bcrypt.hash('TestPassword123!', 10),
      });
      const requester = await createTestUser({
        passwordHash: await bcrypt.hash('TestPassword123!', 10),
      });
      const community = await createTestCommunity(owner.id);

      await prisma.communityMember.create({
        data: {
          userId: requester.id,
          communityId: community.id,
          role: 'member',
        },
      });

      const request = await prisma.miningRequest.create({
        data: {
          requesterId: requester.id,
          communityId: community.id,
          cryptocurrency: 'BTC',
          requestedHashrate: BigInt('100000000'),
          durationMinutes: 120,
          status: 'active',
          startedAt: new Date(),
        },
      });

      const { accessToken } = generateTestTokens(requester.id, requester.email);

      const response = await makeRequest()
        .post(`${API_PREFIX}/${request.id}/stop`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body.status).toBe('success');
      expect(response.body.data.request.status).toBe('completed');
      expect(response.body.data.request.completedAt).not.toBeNull();
    });

    it('should return 400 if request is not active', async () => {
      const owner = await createTestUser({
        passwordHash: await bcrypt.hash('TestPassword123!', 10),
      });
      const requester = await createTestUser({
        passwordHash: await bcrypt.hash('TestPassword123!', 10),
      });
      const community = await createTestCommunity(owner.id);

      await prisma.communityMember.create({
        data: {
          userId: requester.id,
          communityId: community.id,
          role: 'member',
        },
      });

      const request = await prisma.miningRequest.create({
        data: {
          requesterId: requester.id,
          communityId: community.id,
          cryptocurrency: 'BTC',
          requestedHashrate: BigInt('100000000'),
          durationMinutes: 120,
          status: 'pending',
        },
      });

      const { accessToken } = generateTestTokens(requester.id, requester.email);

      const response = await makeRequest()
        .post(`${API_PREFIX}/${request.id}/stop`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(400);

      expect(response.body.status).toBe('error');
    });
  });

  describe('GET /active', () => {
    it('should return only active mining requests', async () => {
      const owner = await createTestUser({
        passwordHash: await bcrypt.hash('TestPassword123!', 10),
      });
      const requester = await createTestUser({
        passwordHash: await bcrypt.hash('TestPassword123!', 10),
      });
      const community = await createTestCommunity(owner.id);

      await prisma.communityMember.create({
        data: {
          userId: requester.id,
          communityId: community.id,
          role: 'member',
        },
      });

      await prisma.miningRequest.createMany({
        data: [
          {
            requesterId: requester.id,
            communityId: community.id,
            cryptocurrency: 'BTC',
            requestedHashrate: BigInt('100000000'),
            durationMinutes: 120,
            status: 'pending',
          },
          {
            requesterId: requester.id,
            communityId: community.id,
            cryptocurrency: 'BTC',
            requestedHashrate: BigInt('200000000'),
            durationMinutes: 60,
            status: 'active',
            startedAt: new Date(),
          },
          {
            requesterId: requester.id,
            communityId: community.id,
            cryptocurrency: 'BTC',
            requestedHashrate: BigInt('150000000'),
            durationMinutes: 90,
            status: 'completed',
            startedAt: new Date(),
            completedAt: new Date(),
          },
        ],
      });

      const { accessToken } = generateTestTokens(requester.id, requester.email);

      const response = await makeRequest()
        .get(`${API_PREFIX}/active`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body.status).toBe('success');
      expect(response.body.data.requests).toHaveLength(1);
      expect(response.body.data.requests[0].status).toBe('active');
    });

    it('should return empty array if no active requests', async () => {
      const user = await createTestUser({
        passwordHash: await bcrypt.hash('TestPassword123!', 10),
      });
      const { accessToken } = generateTestTokens(user.id, user.email);

      const response = await makeRequest()
        .get(`${API_PREFIX}/active`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body.status).toBe('success');
      expect(response.body.data.requests).toHaveLength(0);
    });
  });
});
