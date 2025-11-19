import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import { generateAccessToken, generateRefreshToken } from '../../utils/jwt';

export const prisma = new PrismaClient();

// Clean up database after tests
export async function cleanupDatabase() {
  await prisma.miningRequest.deleteMany({});
  await prisma.communityMember.deleteMany({});
  await prisma.community.deleteMany({});
  await prisma.refreshToken.deleteMany({});
  await prisma.hardwareProfile.deleteMany({});
  await prisma.transaction.deleteMany({});
  await prisma.user.deleteMany({});
}

// Create a test user
export async function createTestUser(overrides: any = {}) {
  const defaultUser = {
    email: `test-${Date.now()}@example.com`,
    username: `testuser-${Date.now()}`,
    passwordHash: await bcrypt.hash('TestPassword123!', 10),
    isVerified: true,
    reputationScore: 100,
  };

  return prisma.user.create({
    data: { ...defaultUser, ...overrides },
  });
}

// Create a test community
export async function createTestCommunity(ownerId: string, overrides: any = {}) {
  const defaultCommunity = {
    name: `Test Community ${Date.now()}`,
    description: 'A test community',
    cryptocurrency: 'BTC',
    commissionRate: 500,
    ownerId,
    isVerified: true,
    memberCount: 1,
    totalHashrate: BigInt('1000000000'),
  };

  const community = await prisma.community.create({
    data: { ...defaultCommunity, ...overrides },
  });

  // Add owner as member
  await prisma.communityMember.create({
    data: {
      userId: ownerId,
      communityId: community.id,
      role: 'owner',
    },
  });

  return community;
}

// Create a test mining request
export async function createTestMiningRequest(
  requesterId: string,
  communityId: string,
  overrides: any = {}
) {
  const defaultRequest = {
    requesterId,
    communityId,
    cryptocurrency: 'BTC',
    requestedHashrate: BigInt('100000000'),
    durationMinutes: 120,
    status: 'pending' as const,
    totalMined: 0,
  };

  return prisma.miningRequest.create({
    data: { ...defaultRequest, ...overrides },
  });
}

// Generate test tokens
export function generateTestTokens(userId: string, email: string) {
  const accessToken = generateAccessToken({ sub: userId, email });
  const refreshToken = generateRefreshToken({ sub: userId });
  return { accessToken, refreshToken };
}

// Create authorization header
export function createAuthHeader(accessToken: string) {
  return `Bearer ${accessToken}`;
}

// Mock Express request/response
export function mockRequest(overrides: any = {}) {
  return {
    body: {},
    params: {},
    query: {},
    headers: {},
    user: null,
    ...overrides,
  };
}

export function mockResponse() {
  const res: any = {
    statusCode: 200,
    json: jest.fn().mockReturnThis(),
    status: jest.fn().mockReturnThis(),
    send: jest.fn().mockReturnThis(),
    setHeader: jest.fn().mockReturnThis(),
  };
  return res;
}

export function mockNext() {
  return jest.fn();
}
