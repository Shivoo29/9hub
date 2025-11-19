import { describe, it, expect, beforeAll, afterAll, beforeEach } from '@jest/globals';
import { makeRequest } from '../../__tests__/helpers/testServer';
import { prisma, cleanupDatabase, createTestUser } from '../../__tests__/helpers/testUtils';
import bcrypt from 'bcrypt';

describe('Auth API Endpoints', () => {
  const API_PREFIX = '/api/v1/auth';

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

  describe('POST /signup', () => {
    it('should register a new user successfully', async () => {
      const signupData = {
        email: 'newuser@example.com',
        username: 'newuser',
        password: 'SecurePass123!',
      };

      const response = await makeRequest()
        .post(`${API_PREFIX}/signup`)
        .send(signupData)
        .expect(201);

      expect(response.body.status).toBe('success');
      expect(response.body.data).toHaveProperty('user');
      expect(response.body.data).toHaveProperty('accessToken');
      expect(response.body.data).toHaveProperty('refreshToken');
      expect(response.body.data.user.email).toBe(signupData.email);
      expect(response.body.data.user.username).toBe(signupData.username);
      expect(response.body.data.user).not.toHaveProperty('passwordHash');
    });

    it('should return 400 for invalid email', async () => {
      const response = await makeRequest()
        .post(`${API_PREFIX}/signup`)
        .send({
          email: 'invalid-email',
          username: 'user',
          password: 'SecurePass123!',
        })
        .expect(400);

      expect(response.body.status).toBe('error');
    });

    it('should return 400 for weak password', async () => {
      const response = await makeRequest()
        .post(`${API_PREFIX}/signup`)
        .send({
          email: 'user@example.com',
          username: 'user',
          password: 'weak',
        })
        .expect(400);

      expect(response.body.status).toBe('error');
    });

    it('should return 400 for duplicate email', async () => {
      const existingUser = await createTestUser({
        email: 'existing@example.com',
      });

      const response = await makeRequest()
        .post(`${API_PREFIX}/signup`)
        .send({
          email: existingUser.email,
          username: 'newuser',
          password: 'SecurePass123!',
        })
        .expect(400);

      expect(response.body.status).toBe('error');
      expect(response.body.message).toContain('email');
    });

    it('should return 400 for duplicate username', async () => {
      const existingUser = await createTestUser({
        username: 'existinguser',
      });

      const response = await makeRequest()
        .post(`${API_PREFIX}/signup`)
        .send({
          email: 'new@example.com',
          username: existingUser.username,
          password: 'SecurePass123!',
        })
        .expect(400);

      expect(response.body.status).toBe('error');
      expect(response.body.message).toContain('username');
    });
  });

  describe('POST /login', () => {
    it('should login with valid credentials', async () => {
      const password = 'TestPassword123!';
      const user = await createTestUser({
        email: 'test@example.com',
        passwordHash: await bcrypt.hash(password, 10),
        isVerified: true,
      });

      const response = await makeRequest()
        .post(`${API_PREFIX}/login`)
        .send({
          email: user.email,
          password,
        })
        .expect(200);

      expect(response.body.status).toBe('success');
      expect(response.body.data).toHaveProperty('user');
      expect(response.body.data).toHaveProperty('accessToken');
      expect(response.body.data).toHaveProperty('refreshToken');
      expect(response.body.data.user.email).toBe(user.email);
    });

    it('should return 401 for invalid email', async () => {
      const response = await makeRequest()
        .post(`${API_PREFIX}/login`)
        .send({
          email: 'nonexistent@example.com',
          password: 'SomePassword123!',
        })
        .expect(401);

      expect(response.body.status).toBe('error');
    });

    it('should return 401 for invalid password', async () => {
      const user = await createTestUser({
        email: 'test@example.com',
        passwordHash: await bcrypt.hash('CorrectPassword123!', 10),
        isVerified: true,
      });

      const response = await makeRequest()
        .post(`${API_PREFIX}/login`)
        .send({
          email: user.email,
          password: 'WrongPassword123!',
        })
        .expect(401);

      expect(response.body.status).toBe('error');
    });

    it('should return 401 for unverified user', async () => {
      const password = 'TestPassword123!';
      const user = await createTestUser({
        email: 'unverified@example.com',
        passwordHash: await bcrypt.hash(password, 10),
        isVerified: false,
      });

      const response = await makeRequest()
        .post(`${API_PREFIX}/login`)
        .send({
          email: user.email,
          password,
        })
        .expect(401);

      expect(response.body.status).toBe('error');
    });

    it('should return 400 for missing fields', async () => {
      const response = await makeRequest()
        .post(`${API_PREFIX}/login`)
        .send({
          email: 'test@example.com',
        })
        .expect(400);

      expect(response.body.status).toBe('error');
    });
  });

  describe('POST /refresh', () => {
    it('should refresh access token with valid refresh token', async () => {
      const password = 'TestPassword123!';
      const user = await createTestUser({
        email: 'test@example.com',
        passwordHash: await bcrypt.hash(password, 10),
        isVerified: true,
      });

      // Login to get refresh token
      const loginResponse = await makeRequest()
        .post(`${API_PREFIX}/login`)
        .send({
          email: user.email,
          password,
        });

      const { refreshToken } = loginResponse.body.data;

      // Use refresh token to get new access token
      const response = await makeRequest()
        .post(`${API_PREFIX}/refresh`)
        .send({ refreshToken })
        .expect(200);

      expect(response.body.status).toBe('success');
      expect(response.body.data).toHaveProperty('accessToken');
      expect(response.body.data).toHaveProperty('refreshToken');
    });

    it('should return 401 for invalid refresh token', async () => {
      const response = await makeRequest()
        .post(`${API_PREFIX}/refresh`)
        .send({ refreshToken: 'invalid-token' })
        .expect(401);

      expect(response.body.status).toBe('error');
    });

    it('should return 400 for missing refresh token', async () => {
      const response = await makeRequest()
        .post(`${API_PREFIX}/refresh`)
        .send({})
        .expect(400);

      expect(response.body.status).toBe('error');
    });
  });

  describe('POST /logout', () => {
    it('should logout successfully', async () => {
      const password = 'TestPassword123!';
      const user = await createTestUser({
        email: 'test@example.com',
        passwordHash: await bcrypt.hash(password, 10),
        isVerified: true,
      });

      // Login to get tokens
      const loginResponse = await makeRequest()
        .post(`${API_PREFIX}/login`)
        .send({
          email: user.email,
          password,
        });

      const { refreshToken } = loginResponse.body.data;

      // Logout
      const response = await makeRequest()
        .post(`${API_PREFIX}/logout`)
        .send({ refreshToken })
        .expect(200);

      expect(response.body.status).toBe('success');
      expect(response.body.message).toContain('Logged out');

      // Verify token is revoked
      const tokenInDb = await prisma.refreshToken.findFirst({
        where: { token: refreshToken },
      });
      expect(tokenInDb?.isRevoked).toBe(true);
    });

    it('should handle logout with non-existent token gracefully', async () => {
      const response = await makeRequest()
        .post(`${API_PREFIX}/logout`)
        .send({ refreshToken: 'non-existent-token' })
        .expect(200);

      expect(response.body.status).toBe('success');
    });
  });

  describe('GET /me', () => {
    it('should return current user with valid token', async () => {
      const password = 'TestPassword123!';
      const user = await createTestUser({
        email: 'test@example.com',
        username: 'testuser',
        passwordHash: await bcrypt.hash(password, 10),
        isVerified: true,
      });

      // Login to get access token
      const loginResponse = await makeRequest()
        .post(`${API_PREFIX}/login`)
        .send({
          email: user.email,
          password,
        });

      const { accessToken } = loginResponse.body.data;

      // Get current user
      const response = await makeRequest()
        .get(`${API_PREFIX}/me`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body.status).toBe('success');
      expect(response.body.data.user.id).toBe(user.id);
      expect(response.body.data.user.email).toBe(user.email);
      expect(response.body.data.user.username).toBe(user.username);
      expect(response.body.data.user).not.toHaveProperty('passwordHash');
    });

    it('should return 401 without token', async () => {
      const response = await makeRequest()
        .get(`${API_PREFIX}/me`)
        .expect(401);

      expect(response.body.status).toBe('error');
    });

    it('should return 401 with invalid token', async () => {
      const response = await makeRequest()
        .get(`${API_PREFIX}/me`)
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);

      expect(response.body.status).toBe('error');
    });
  });
});
