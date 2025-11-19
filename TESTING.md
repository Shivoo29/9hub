# Testing Guide

This document describes how to run tests for the MineHub MVP project.

## Backend Testing

### Test Stack
- **Jest**: Test framework
- **ts-jest**: TypeScript support for Jest
- **Supertest**: HTTP integration testing
- **Prisma**: Database testing with test database

### Running Tests

```bash
# Navigate to backend directory
cd backend

# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm test -- --coverage

# Run specific test file
npm test -- auth.service.test.ts

# Run specific test suite
npm test -- --testNamePattern="AuthService"
```

### Test Structure

```
backend/src/
├── __tests__/
│   ├── setup.ts                    # Global test setup
│   └── helpers/
│       ├── testUtils.ts            # Test utilities and factories
│       └── testServer.ts           # Test server helpers
├── services/__tests__/
│   ├── auth.service.test.ts        # Auth service unit tests
│   ├── community.service.test.ts   # Community service unit tests
│   └── mining.service.test.ts      # Mining service unit tests
└── routes/__tests__/
    ├── auth.routes.test.ts         # Auth API integration tests
    └── mining.routes.test.ts       # Mining API integration tests
```

### Coverage Thresholds

The project enforces 80% code coverage across:
- Branches
- Functions
- Lines
- Statements

### Test Database Setup

Tests use a separate test database configured via `DATABASE_URL` environment variable. The test setup automatically:
1. Connects to the test database
2. Cleans up data before each test
3. Disconnects after all tests complete

**Important:** Never run tests against your production database!

## Backend Test Categories

### Unit Tests
Test individual services in isolation:
- `auth.service.test.ts`: User signup, login, token refresh, logout
- `community.service.test.ts`: Community CRUD, member management
- `mining.service.test.ts`: Mining request lifecycle

### Integration Tests
Test API endpoints end-to-end:
- `auth.routes.test.ts`: Auth API endpoints
- `mining.routes.test.ts`: Mining API endpoints

### Test Helpers

#### createTestUser()
Creates a test user with default or custom properties:
```typescript
const user = await createTestUser({
  email: 'custom@example.com',
  username: 'customuser',
});
```

#### createTestCommunity()
Creates a test community with owner:
```typescript
const community = await createTestCommunity(ownerId, {
  name: 'Custom Community',
  cryptocurrency: 'BTC',
});
```

#### createTestMiningRequest()
Creates a test mining request:
```typescript
const request = await createTestMiningRequest(requesterId, communityId, {
  status: 'active',
});
```

#### generateTestTokens()
Generates JWT tokens for testing:
```typescript
const { accessToken, refreshToken } = generateTestTokens(userId, email);
```

## Frontend Testing (Future)

### Test Stack (Planned)
- **Jest**: Test framework
- **React Testing Library**: Component testing
- **Playwright**: E2E testing

### Running Frontend Tests

```bash
# Navigate to frontend directory
cd frontend

# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run E2E tests
npm run test:e2e
```

## Writing New Tests

### Unit Test Example

```typescript
import { describe, it, expect, beforeEach } from '@jest/globals';
import myService from '../myService';
import { cleanupDatabase } from '../../__tests__/helpers/testUtils';

describe('MyService', () => {
  beforeEach(async () => {
    await cleanupDatabase();
  });

  describe('myMethod', () => {
    it('should do something correctly', async () => {
      const result = await myService.myMethod(params);
      expect(result).toBeDefined();
      expect(result.property).toBe(expectedValue);
    });

    it('should throw error for invalid input', async () => {
      await expect(
        myService.myMethod(invalidParams)
      ).rejects.toThrow(ErrorType);
    });
  });
});
```

### Integration Test Example

```typescript
import { makeRequest } from '../../__tests__/helpers/testServer';
import { generateTestTokens } from '../../__tests__/helpers/testUtils';

describe('My API Endpoint', () => {
  it('should return data with authentication', async () => {
    const user = await createTestUser();
    const { accessToken } = generateTestTokens(user.id, user.email);

    const response = await makeRequest()
      .get('/api/v1/my-endpoint')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(response.body.status).toBe('success');
    expect(response.body.data).toBeDefined();
  });

  it('should return 401 without authentication', async () => {
    const response = await makeRequest()
      .get('/api/v1/my-endpoint')
      .expect(401);

    expect(response.body.status).toBe('error');
  });
});
```

## Best Practices

1. **Clean up after tests**: Always use `cleanupDatabase()` in `beforeEach()` or `afterAll()`
2. **Use factories**: Leverage test utilities like `createTestUser()` for consistent test data
3. **Test error cases**: Don't just test the happy path - test validation and error handling
4. **Be specific**: Use descriptive test names that explain what's being tested
5. **Avoid test interdependence**: Each test should be able to run independently
6. **Mock external services**: Don't make real API calls or send real emails in tests
7. **Keep tests fast**: Use test database and avoid unnecessary delays

## Continuous Integration

Tests automatically run on:
- Pull request creation
- Push to main branch
- Pre-commit hooks (optional)

CI will fail if:
- Any test fails
- Coverage drops below 80%
- TypeScript compilation errors

## Troubleshooting

### Tests fail with database connection errors
- Ensure PostgreSQL is running
- Check DATABASE_URL in test setup
- Verify test database exists

### Tests timeout
- Increase Jest timeout in jest.config.js
- Check for unresolved promises
- Ensure database cleanup completes

### Coverage below threshold
- Run `npm test -- --coverage` to see uncovered code
- Add tests for uncovered branches/functions
- Review coverage report in `backend/coverage/` directory

## Resources

- [Jest Documentation](https://jestjs.io/docs/getting-started)
- [Supertest Documentation](https://github.com/visionmedia/supertest)
- [Prisma Testing Guide](https://www.prisma.io/docs/guides/testing)
- [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/)
