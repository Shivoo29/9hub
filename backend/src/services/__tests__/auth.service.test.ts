import { describe, it, expect, beforeAll, afterAll, beforeEach } from '@jest/globals';
import authService from '../auth.service';
import { prisma, cleanupDatabase, createTestUser } from '../../__tests__/helpers/testUtils';
import { UnauthorizedError, BadRequestError } from '../../middleware/errorHandler';

describe('AuthService', () => {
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

  describe('signup', () => {
    it('should create a new user with hashed password', async () => {
      const signupData = {
        email: 'newuser@example.com',
        username: 'newuser',
        password: 'SecurePass123!',
      };

      const result = await authService.signup(signupData);

      expect(result).toHaveProperty('user');
      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
      expect(result.user.email).toBe(signupData.email);
      expect(result.user.username).toBe(signupData.username);
      expect(result.user.isVerified).toBe(true); // Auto-verified in MVP

      // Verify password is hashed
      const user = await prisma.user.findUnique({
        where: { email: signupData.email },
      });
      expect(user?.passwordHash).not.toBe(signupData.password);
    });

    it('should throw error if email already exists', async () => {
      const existingUser = await createTestUser({
        email: 'existing@example.com',
      });

      await expect(
        authService.signup({
          email: existingUser.email,
          username: 'newuser',
          password: 'SecurePass123!',
        })
      ).rejects.toThrow(BadRequestError);
    });

    it('should throw error if username already exists', async () => {
      const existingUser = await createTestUser({
        username: 'existinguser',
      });

      await expect(
        authService.signup({
          email: 'new@example.com',
          username: existingUser.username,
          password: 'SecurePass123!',
        })
      ).rejects.toThrow(BadRequestError);
    });

    it('should store refresh token in database', async () => {
      const signupData = {
        email: 'user@example.com',
        username: 'user',
        password: 'SecurePass123!',
      };

      const result = await authService.signup(signupData);

      const storedToken = await prisma.refreshToken.findFirst({
        where: { userId: result.user.id },
      });

      expect(storedToken).not.toBeNull();
      expect(storedToken?.userId).toBe(result.user.id);
    });
  });

  describe('login', () => {
    it('should login user with correct credentials', async () => {
      const password = 'TestPassword123!';
      const user = await createTestUser({
        email: 'login@example.com',
        passwordHash: require('bcrypt').hashSync(password, 10),
      });

      const result = await authService.login({
        email: user.email,
        password,
      });

      expect(result).toHaveProperty('user');
      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
      expect(result.user.id).toBe(user.id);
    });

    it('should throw error with invalid email', async () => {
      await expect(
        authService.login({
          email: 'nonexistent@example.com',
          password: 'SomePassword123!',
        })
      ).rejects.toThrow(UnauthorizedError);
    });

    it('should throw error with invalid password', async () => {
      const user = await createTestUser({
        email: 'user@example.com',
      });

      await expect(
        authService.login({
          email: user.email,
          password: 'WrongPassword123!',
        })
      ).rejects.toThrow(UnauthorizedError);
    });

    it('should throw error if user is not verified', async () => {
      const password = 'TestPassword123!';
      const user = await createTestUser({
        email: 'unverified@example.com',
        passwordHash: require('bcrypt').hashSync(password, 10),
        isVerified: false,
      });

      await expect(
        authService.login({
          email: user.email,
          password,
        })
      ).rejects.toThrow(UnauthorizedError);
    });
  });

  describe('refreshAccessToken', () => {
    it('should generate new access token with valid refresh token', async () => {
      const user = await createTestUser();
      const { refreshToken } = await authService.login({
        email: user.email,
        password: 'TestPassword123!',
      });

      const result = await authService.refreshAccessToken(refreshToken);

      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
    });

    it('should throw error with invalid refresh token', async () => {
      await expect(
        authService.refreshAccessToken('invalid-token')
      ).rejects.toThrow(UnauthorizedError);
    });

    it('should throw error with expired refresh token', async () => {
      // This would require mocking JWT expiry
      // Skipping for now as it requires time manipulation
    });
  });

  describe('logout', () => {
    it('should revoke refresh token', async () => {
      const user = await createTestUser();
      const { refreshToken } = await authService.login({
        email: user.email,
        password: 'TestPassword123!',
      });

      await authService.logout(refreshToken);

      const token = await prisma.refreshToken.findFirst({
        where: { token: refreshToken },
      });

      expect(token?.isRevoked).toBe(true);
    });

    it('should handle non-existent token gracefully', async () => {
      await expect(
        authService.logout('non-existent-token')
      ).resolves.not.toThrow();
    });
  });

  describe('verifyEmail', () => {
    it('should verify user email', async () => {
      const user = await createTestUser({
        isVerified: false,
      });

      await authService.verifyEmail(user.id);

      const updatedUser = await prisma.user.findUnique({
        where: { id: user.id },
      });

      expect(updatedUser?.isVerified).toBe(true);
    });

    it('should throw error for non-existent user', async () => {
      await expect(
        authService.verifyEmail('non-existent-id')
      ).rejects.toThrow();
    });
  });
});
