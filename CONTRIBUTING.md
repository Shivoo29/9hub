# 🤝 CONTRIBUTING TO MINEHUB

Thank you for your interest in contributing to MineHub! This document provides guidelines and instructions for contributing to the project.

---

## 📋 TABLE OF CONTENTS

1. [Code of Conduct](#code-of-conduct)
2. [Getting Started](#getting-started)
3. [Development Workflow](#development-workflow)
4. [Code Standards](#code-standards)
5. [Commit Guidelines](#commit-guidelines)
6. [Pull Request Process](#pull-request-process)
7. [Testing Guidelines](#testing-guidelines)
8. [Documentation](#documentation)
9. [Issue Reporting](#issue-reporting)

---

## 📜 CODE OF CONDUCT

### **Our Pledge**

We are committed to providing a welcoming and inspiring community for all. Please be respectful of differing viewpoints and experiences.

### **Expected Behavior**

- ✅ Be respectful and inclusive
- ✅ Provide constructive feedback
- ✅ Accept criticism gracefully
- ✅ Focus on what's best for the community
- ✅ Show empathy towards others

### **Unacceptable Behavior**

- ❌ Harassment or discrimination
- ❌ Trolling or insulting comments
- ❌ Personal or political attacks
- ❌ Publishing others' private information
- ❌ Unprofessional conduct

**Reporting**: Email conduct@minehub.io for violations.

---

## 🚀 GETTING STARTED

### **Step 1: Fork the Repository**

```bash
# Click "Fork" button on GitHub
# Clone your fork
git clone https://github.com/YOUR_USERNAME/minehub.git
cd minehub

# Add upstream remote
git remote add upstream https://github.com/minehub/minehub.git
```

### **Step 2: Set Up Development Environment**

Follow the [SETUP_GUIDE.md](./SETUP_GUIDE.md) to configure your local environment.

### **Step 3: Create a Feature Branch**

```bash
# Update your local main
git checkout main
git pull upstream main

# Create feature branch
git checkout -b feature/your-feature-name
```

### **Branch Naming Convention**

```
feature/   - New features (feature/add-gpu-support)
fix/       - Bug fixes (fix/memory-leak)
docs/      - Documentation (docs/update-readme)
refactor/  - Code refactoring (refactor/auth-service)
test/      - Adding tests (test/community-api)
chore/     - Maintenance (chore/update-dependencies)
```

---

## 🔄 DEVELOPMENT WORKFLOW

### **1. Make Changes**

```bash
# Edit files
code .

# Run development server
npm run dev  # (in respective directory)
```

### **2. Test Your Changes**

```bash
# Run tests
npm test

# Run linter
npm run lint

# Type check (TypeScript)
npm run type-check
```

### **3. Commit Changes**

```bash
# Stage changes
git add .

# Commit (pre-commit hooks will run)
git commit -m "feat: add GPU temperature monitoring"
```

### **4. Push to Your Fork**

```bash
git push origin feature/your-feature-name
```

### **5. Create Pull Request**

Go to your fork on GitHub and click "New Pull Request".

---

## 📝 CODE STANDARDS

### **TypeScript/JavaScript**

#### **Style Guide**

```typescript
// ✅ GOOD
interface UserProfile {
  id: string;
  username: string;
  email: string;
  createdAt: Date;
}

export function createUser(profile: UserProfile): Promise<User> {
  // Validate input
  if (!profile.email) {
    throw new Error('Email is required');
  }
  
  // Implementation
  return userService.create(profile);
}

// ❌ BAD
function create_user(profile: any) {
  return userService.create(profile);
}
```

#### **Rules**

- Use **TypeScript** for all new code
- Use **camelCase** for variables and functions
- Use **PascalCase** for classes and interfaces
- Use **UPPER_SNAKE_CASE** for constants
- Always specify return types
- Avoid `any` type (use `unknown` or proper types)
- Use async/await over callbacks
- Prefer functional programming patterns
- Maximum line length: 100 characters
- Use 2 spaces for indentation

#### **ESLint Configuration**

```json
{
  "extends": [
    "eslint:recommended",
    "plugin:@typescript-eslint/recommended",
    "plugin:react/recommended",
    "plugin:react-hooks/recommended",
    "prettier"
  ],
  "rules": {
    "no-console": "warn",
    "@typescript-eslint/no-explicit-any": "error",
    "@typescript-eslint/explicit-function-return-type": "warn",
    "react/prop-types": "off"
  }
}
```

---

### **React Components**

#### **Functional Components**

```typescript
// ✅ GOOD - Functional component with TypeScript
import { FC } from 'react';

interface ButtonProps {
  label: string;
  onClick: () => void;
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
}

export const BrutalButton: FC<ButtonProps> = ({
  label,
  onClick,
  variant = 'primary',
  disabled = false
}) => {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`brutal-button brutal-button--${variant}`}
    >
      {label}
    </button>
  );
};

// ❌ BAD - Missing types, unclear naming
export const Button = ({ label, onClick }: any) => {
  return <button onClick={onClick}>{label}</button>;
};
```

#### **Custom Hooks**

```typescript
// ✅ GOOD
import { useState, useEffect } from 'react';

interface MiningStats {
  hashrate: number;
  sharesFound: number;
}

export function useMiningStats(requestId: string): {
  stats: MiningStats | null;
  loading: boolean;
  error: Error | null;
} {
  const [stats, setStats] = useState<MiningStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    fetchMiningStats(requestId)
      .then(setStats)
      .catch(setError)
      .finally(() => setLoading(false));
  }, [requestId]);

  return { stats, loading, error };
}
```

---

### **Python Code**

#### **Style Guide (PEP 8)**

```python
# ✅ GOOD
from typing import Dict, List, Optional
import logging

logger = logging.getLogger(__name__)

class MiningDaemon:
    """Manages cryptocurrency mining operations."""
    
    def __init__(self, config: Dict[str, any]):
        self.config = config
        self._active_miners: List[str] = []
    
    def start_mining(
        self,
        algorithm: str,
        pool_url: str,
        wallet: str
    ) -> Optional[str]:
        """
        Start a new mining session.
        
        Args:
            algorithm: Mining algorithm to use
            pool_url: Mining pool URL
            wallet: Wallet address for payouts
            
        Returns:
            Mining session ID if successful, None otherwise
        """
        try:
            # Implementation
            logger.info(f"Starting mining with {algorithm}")
            return session_id
        except Exception as e:
            logger.error(f"Failed to start mining: {e}")
            return None

# ❌ BAD
def start_mining(algo, pool, wallet):
    # No types, no docstring
    return session_id
```

#### **Rules**

- Follow PEP 8 style guide
- Use type hints for all function parameters
- Write docstrings for all public methods
- Use descriptive variable names
- Maximum line length: 88 characters (Black default)
- Use `snake_case` for variables and functions
- Use `PascalCase` for classes

---

### **Solidity Smart Contracts**

```solidity
// ✅ GOOD
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/security/ReentrancyGuard.sol";

/// @title Commission Distribution Contract
/// @notice Manages commission payments to community members
/// @dev Implements ReentrancyGuard for security
contract CommissionDistribution is ReentrancyGuard {
    
    struct Payment {
        uint256 amount;
        uint256 timestamp;
        bool distributed;
    }
    
    mapping(uint256 => Payment) public payments;
    
    event CommissionDistributed(
        uint256 indexed requestId,
        uint256 amount,
        address[] lenders
    );
    
    /// @notice Distributes commission to lenders
    /// @param _requestId The mining request ID
    /// @param _lenders Array of lender addresses
    /// @param _shares Array of share percentages (basis points)
    function distributeCommission(
        uint256 _requestId,
        address[] memory _lenders,
        uint256[] memory _shares
    ) external nonReentrant {
        require(_lenders.length == _shares.length, "Length mismatch");
        require(!payments[_requestId].distributed, "Already distributed");
        
        // Implementation
        
        emit CommissionDistributed(_requestId, totalAmount, _lenders);
    }
}

// ❌ BAD
contract Commission {
    function dist(uint id, address[] memory l, uint[] memory s) external {
        // No comments, unclear names, no security checks
    }
}
```

---

## 📝 COMMIT GUIDELINES

### **Commit Message Format**

```
<type>(<scope>): <subject>

<body>

<footer>
```

### **Types**

- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting)
- `refactor`: Code refactoring
- `test`: Adding or updating tests
- `chore`: Maintenance tasks
- `perf`: Performance improvements
- `ci`: CI/CD changes

### **Examples**

```bash
# Good commits
git commit -m "feat(api): add GPU monitoring endpoint"
git commit -m "fix(frontend): resolve memory leak in dashboard"
git commit -m "docs(readme): update installation instructions"
git commit -m "test(auth): add integration tests for login flow"

# Bad commits
git commit -m "fixed bug"
git commit -m "update"
git commit -m "asdfghjkl"
```

### **Detailed Commit**

```
feat(mining): implement multi-algorithm support

- Add algorithm router service
- Integrate T-Rex miner for Ethereum
- Add auto-switching logic based on profitability
- Update mining daemon configuration

Closes #123
```

---

## 🔀 PULL REQUEST PROCESS

### **Before Creating PR**

- [ ] Code follows style guidelines
- [ ] All tests pass locally
- [ ] New tests added for new features
- [ ] Documentation updated
- [ ] Commit messages follow convention
- [ ] No merge conflicts with main

### **PR Title Format**

```
[Type] Brief description

Examples:
[Feature] Add GPU temperature monitoring
[Fix] Resolve database connection timeout
[Docs] Update API documentation
```

### **PR Description Template**

```markdown
## Description
Brief description of changes

## Motivation and Context
Why is this change needed? What problem does it solve?

## Type of Change
- [ ] Bug fix (non-breaking change fixing an issue)
- [ ] New feature (non-breaking change adding functionality)
- [ ] Breaking change (fix or feature causing existing functionality to break)
- [ ] Documentation update

## How Has This Been Tested?
Describe tests that verify your changes

## Screenshots (if applicable)
Add screenshots for UI changes

## Checklist
- [ ] My code follows the code style of this project
- [ ] I have performed a self-review of my code
- [ ] I have commented my code where necessary
- [ ] I have updated the documentation
- [ ] My changes generate no new warnings
- [ ] I have added tests that prove my fix/feature works
- [ ] New and existing tests pass locally
```

### **Review Process**

1. **Automated Checks**: CI/CD runs linting, tests, builds
2. **Code Review**: At least 1 maintainer approval required
3. **Address Feedback**: Make requested changes
4. **Merge**: Maintainer will merge after approval

### **Merge Strategy**

- Use **Squash and Merge** for feature branches
- Use **Rebase and Merge** for small fixes
- Never force push to main

---

## 🧪 TESTING GUIDELINES

### **Test Coverage Requirements**

- **Minimum Coverage**: 80% overall
- **Critical Paths**: 95% coverage
- **New Features**: Must include tests

### **Testing Pyramid**

```
         /\
        /  \  E2E Tests (10%)
       /    \
      /------\ Integration Tests (30%)
     /        \
    /----------\ Unit Tests (60%)
```

### **Unit Tests**

```typescript
// Example unit test (Jest)
import { calculateCommission } from './commission';

describe('calculateCommission', () => {
  it('should calculate 5% commission correctly', () => {
    const amount = 1000;
    const rate = 500; // 5% in basis points
    
    expect(calculateCommission(amount, rate)).toBe(50);
  });
  
  it('should throw error for invalid rate', () => {
    expect(() => calculateCommission(1000, -1)).toThrow();
  });
  
  it('should handle zero amount', () => {
    expect(calculateCommission(0, 500)).toBe(0);
  });
});
```

### **Integration Tests**

```typescript
// Example integration test (Supertest)
import request from 'supertest';
import app from './app';

describe('POST /api/v1/communities', () => {
  it('should create a new community', async () => {
    const response = await request(app)
      .post('/api/v1/communities')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        name: 'Test Community',
        cryptocurrency: 'ETH',
        commissionRate: 500
      })
      .expect(201);
    
    expect(response.body).toHaveProperty('id');
    expect(response.body.name).toBe('Test Community');
  });
});
```

### **E2E Tests**

```typescript
// Example E2E test (Playwright)
import { test, expect } from '@playwright/test';

test('user can create and join community', async ({ page }) => {
  // Login
  await page.goto('http://localhost:3000/login');
  await page.fill('[name="email"]', 'test@example.com');
  await page.fill('[name="password"]', 'password');
  await page.click('button[type="submit"]');
  
  // Create community
  await page.goto('http://localhost:3000/communities/create');
  await page.fill('[name="name"]', 'My Test Community');
  await page.selectOption('[name="crypto"]', 'ETH');
  await page.fill('[name="commission"]', '5');
  await page.click('button[type="submit"]');
  
  // Verify creation
  await expect(page).toHaveURL(/\/communities\/\w+/);
  await expect(page.locator('h1')).toContainText('My Test Community');
});
```

---

## 📖 DOCUMENTATION

### **Required Documentation**

For every new feature:

- [ ] Code comments (JSDoc/docstring)
- [ ] API documentation (Swagger/OpenAPI)
- [ ] User-facing documentation
- [ ] README updates if needed

### **Code Comments**

```typescript
/**
 * Calculates the commission amount based on mining earnings
 * 
 * @param earnings - Total mining earnings in cryptocurrency
 * @param commissionRate - Commission rate in basis points (100 = 1%)
 * @returns Calculated commission amount
 * @throws {Error} If commission rate is invalid
 * 
 * @example
 * const commission = calculateCommission(1000, 500); // 50 (5% of 1000)
 */
export function calculateCommission(
  earnings: number,
  commissionRate: number
): number {
  if (commissionRate < 0 || commissionRate > 10000) {
    throw new Error('Invalid commission rate');
  }
  
  return (earnings * commissionRate) / 10000;
}
```

### **API Documentation**

Use OpenAPI/Swagger annotations:

```typescript
/**
 * @swagger
 * /api/v1/communities:
 *   post:
 *     summary: Create a new community
 *     tags: [Communities]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateCommunityRequest'
 *     responses:
 *       201:
 *         description: Community created successfully
 *       400:
 *         description: Invalid request
 *       401:
 *         description: Unauthorized
 */
router.post('/communities', authMiddleware, communityController.create);
```

---

## 🐛 ISSUE REPORTING

### **Bug Report Template**

```markdown
**Bug Description**
Clear description of the bug

**Steps to Reproduce**
1. Go to '...'
2. Click on '....'
3. Scroll down to '....'
4. See error

**Expected Behavior**
What should happen

**Actual Behavior**
What actually happens

**Screenshots**
If applicable

**Environment**
- OS: [e.g., Ubuntu 22.04]
- Browser: [e.g., Chrome 120]
- Version: [e.g., v1.2.3]

**Additional Context**
Any other relevant information
```

### **Feature Request Template**

```markdown
**Feature Description**
Clear description of the feature

**Problem Statement**
What problem does this solve?

**Proposed Solution**
How should it work?

**Alternatives Considered**
Other solutions you've thought of

**Additional Context**
Mockups, examples, etc.
```

---

## 🎖️ RECOGNITION

Contributors will be:

- ✅ Listed in CONTRIBUTORS.md
- ✅ Mentioned in release notes
- ✅ Eligible for bounties (when available)
- ✅ Invited to contributor Discord channel

**Top contributors may receive:**
- 🏆 NFT badges
- 💰 Platform revenue share
- 🎯 Early access to features
- 🎤 Speaking opportunities

---

## 📞 GETTING HELP

**Stuck? Reach out:**

- 💬 Discord: discord.gg/minehub (#dev-help)
- 📧 Email: dev@minehub.io
- 📖 Docs: docs.minehub.io
- 💭 GitHub Discussions: github.com/minehub/discussions

---

## 🙏 THANK YOU!

Every contribution, no matter how small, is valuable. Thank you for helping make MineHub better!

**Happy coding! 🚀**
