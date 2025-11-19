# ⚡ MINEHUB - Community Mining Marketplace MVP

## 🎯 Project Overview

**MineHub** is a community-driven cryptocurrency mining marketplace where users can pool computational resources democratically. This MVP implements Phase 1 of the MILESTONES.md roadmap.

## ✅ What's Been Implemented

### Backend (Node.js + Express + TypeScript)

✅ **Authentication System**
- User registration with email validation
- Login with JWT tokens (access + refresh)
- Password hashing with bcrypt (12 rounds)
- Token refresh mechanism
- Password reset flow
- Email verification system

✅ **Community Management**
- Create, read, update, delete communities
- Join/leave communities
- Member management
- Community statistics
- Search and filter communities
- Pagination support

✅ **Database (PostgreSQL + Prisma)**
- Complete schema with all MVP models:
  - Users
  - Communities
  - Community Members
  - Mining Requests
  - Transactions
  - Hardware Profiles
  - Refresh Tokens
- Proper indexes for performance
- Foreign key constraints
- Cascading deletes where appropriate

✅ **Security & Middleware**
- JWT authentication middleware
- Request validation with Zod
- Rate limiting (global & endpoint-specific)
- Error handling middleware
- CORS configuration
- Helmet security headers
- Structured logging with Winston

### Frontend (Next.js 14 + TypeScript + Tailwind)

✅ **Neo-Brutalism Design System**
- Custom UI components:
  - BrutalButton (4 variants, 3 sizes)
  - BrutalCard (3 variants)
  - BrutalInput (with labels & error states)
  - BrutalSelect (dropdown)
  - BrutalBadge (5 variants)
  - BrutalModal (portal-based)
- Tailwind configuration with brutal colors
- Custom fonts (Space Grotesk, IBM Plex Mono, Inter)
- Global styles with neo-brutalism theme

✅ **Application Structure**
- Next.js 14 App Router
- React Query for server state
- Zustand for client state
- API client with automatic token refresh
- Auth store with persistence
- Utility functions
- TypeScript strict mode

✅ **Landing Page**
- Hero section with CTAs
- Features showcase
- Statistics display
- Footer

### DevOps & Infrastructure

✅ **Docker Setup**
- Docker Compose configuration
- PostgreSQL service
- Redis service
- Backend service (with hot reload)
- Frontend service (with hot reload)
- Health checks for all services
- Named volumes for persistence

✅ **Development Tools**
- Setup script (`scripts/setup.sh`)
- Environment templates
- ESLint & Prettier configuration
- Git ignore files
- Proper .dockerignore files

---

## 🚀 Quick Start

### Prerequisites

- Docker & Docker Compose
- Node.js 18+ (for local development)
- Git

### Setup Instructions

1. **Clone the repository**
```bash
git clone <repository-url>
cd 9hub
```

2. **Run the setup script**
```bash
chmod +x scripts/setup.sh
./scripts/setup.sh
```

3. **Start the services**
```bash
docker compose up
```

4. **Access the application**
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- API Health: http://localhost:8000/health

### Manual Setup (Without Docker)

#### Backend

```bash
cd backend

# Install dependencies
npm install

# Set up environment
cp .env.example .env
# Edit .env with your configuration

# Run migrations
npm run migrate

# Start development server
npm run dev
```

#### Frontend

```bash
cd frontend

# Install dependencies
npm install

# Set up environment
cp .env.local.example .env.local

# Start development server
npm run dev
```

---

## 📁 Project Structure

```
9hub/
├── backend/                 # Node.js API Server
│   ├── src/
│   │   ├── config/         # Configuration
│   │   ├── controllers/    # Request handlers
│   │   ├── middleware/     # Express middleware
│   │   ├── routes/         # API routes
│   │   ├── schemas/        # Zod validation schemas
│   │   ├── services/       # Business logic
│   │   ├── utils/          # Utilities
│   │   ├── app.ts          # Express app setup
│   │   └── server.ts       # Entry point
│   ├── prisma/
│   │   └── schema.prisma   # Database schema
│   └── package.json
│
├── frontend/                # Next.js App
│   ├── src/
│   │   ├── app/            # App Router pages
│   │   ├── components/
│   │   │   └── ui/         # Neo-Brutalism components
│   │   ├── lib/
│   │   │   ├── api/        # API client
│   │   │   ├── stores/     # Zustand stores
│   │   │   └── utils.ts    # Utility functions
│   │   └── styles/
│   │       └── globals.css # Global styles
│   └── package.json
│
├── docs/                    # Documentation
│   ├── README.md
│   ├── MILESTONES.md
│   ├── TECHNICAL_ARCHITECTURE.md
│   ├── SETUP_GUIDE.md
│   ├── CONTRIBUTING.md
│   └── SECURITY.md
│
├── scripts/                 # Automation scripts
│   └── setup.sh
│
├── docker-compose.yml       # Docker services
├── .env.example             # Environment template
├── .gitignore
└── README.md               # This file
```

---

## 🔧 API Endpoints

### Authentication

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/v1/auth/signup` | Register new user | No |
| POST | `/api/v1/auth/login` | Login user | No |
| POST | `/api/v1/auth/refresh` | Refresh access token | No |
| POST | `/api/v1/auth/logout` | Logout user | No |
| GET | `/api/v1/auth/me` | Get current user | Yes |
| POST | `/api/v1/auth/forgot-password` | Request password reset | No |
| POST | `/api/v1/auth/reset-password` | Reset password | No |
| GET | `/api/v1/auth/verify-email/:token` | Verify email | No |

### Communities

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/v1/communities` | List communities | No |
| POST | `/api/v1/communities` | Create community | Yes |
| GET | `/api/v1/communities/:id` | Get community details | No |
| PUT | `/api/v1/communities/:id` | Update community | Yes (owner) |
| DELETE | `/api/v1/communities/:id` | Delete community | Yes (owner) |
| POST | `/api/v1/communities/:id/join` | Join community | Yes |
| POST | `/api/v1/communities/:id/leave` | Leave community | Yes |
| GET | `/api/v1/communities/:id/members` | Get community members | No |
| GET | `/api/v1/communities/:id/stats` | Get community stats | No |

---

## 🎨 Design System

MineHub uses a **Neo-Brutalism** design system:

### Colors

```css
--brutal-black:   #000000
--brutal-white:   #FFFFFF
--brutal-yellow:  #FFFF00
--brutal-red:     #FF0000
--brutal-blue:    #0000FF
--brutal-green:   #00FF00
--brutal-purple:  #FF00FF
--brutal-cyan:    #00FFFF
```

### Typography

- **Headings**: Space Grotesk (900 weight, uppercase)
- **Body**: Inter
- **Code/Data**: IBM Plex Mono

### UI Characteristics

- ⬛ Thick 4-6px black borders on all elements
- 🎯 High contrast (black/white with accent colors)
- 📐 No rounded corners (sharp geometric shapes)
- 🎨 Bold, impactful typography
- ⚡ Functional-first approach

---

## 📊 What's Next (Remaining MVP Tasks)

Based on MILESTONES.md Phase 1, these features still need to be implemented:

### Backend

- [ ] Mining Request System
  - [ ] Create mining request endpoint
  - [ ] Mining request matching algorithm
  - [ ] WebSocket server for real-time updates
  - [ ] Resource allocation logic

- [ ] Lender Management
  - [ ] Configure lending preferences
  - [ ] Resource availability tracking
  - [ ] Earnings calculation

### Frontend

- [ ] Authentication Pages
  - [ ] Login page
  - [ ] Signup page
  - [ ] Forgot password page
  - [ ] Email verification page

- [ ] Community Pages
  - [ ] Community browser
  - [ ] Community detail page
  - [ ] Create community page
  - [ ] Community dashboard (owner)

- [ ] Mining Dashboard
  - [ ] Mining request form
  - [ ] Real-time mining stats
  - [ ] Active sessions display
  - [ ] Transaction history

- [ ] Lender Dashboard
  - [ ] Configure lending
  - [ ] Current lending status
  - [ ] Earnings overview
  - [ ] Hardware health monitoring

### Testing

- [ ] Backend unit tests (Jest)
- [ ] Backend integration tests (Supertest)
- [ ] Frontend component tests (React Testing Library)
- [ ] End-to-end tests (Playwright)
- [ ] Target: 80%+ code coverage

### DevOps

- [ ] Database seeding script
- [ ] CI/CD pipeline (GitHub Actions)
- [ ] Production Dockerfile
- [ ] Deployment configuration

---

## 🧪 Testing

### Backend Tests

```bash
cd backend

# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Generate coverage report
npm test -- --coverage
```

### Frontend Tests

```bash
cd frontend

# Run component tests
npm test

# Run E2E tests
npm run test:e2e
```

---

## 📝 Environment Variables

### Backend (.env)

```env
PORT=8000
NODE_ENV=development
DATABASE_URL=postgresql://minehub_user:password@localhost:5432/minehub_dev
REDIS_URL=redis://localhost:6379
JWT_SECRET=your-super-secret-jwt-key-min-32-characters
JWT_EXPIRES_IN=15m
REFRESH_TOKEN_EXPIRES_IN=30d
CORS_ORIGIN=http://localhost:3000
```

### Frontend (.env.local)

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_WS_URL=ws://localhost:8000
NEXT_PUBLIC_APP_NAME=MineHub
```

---

## 🔐 Security

- JWT-based authentication with refresh tokens
- Password hashing with bcrypt (12 rounds)
- Rate limiting on all endpoints
- CORS configuration
- Helmet security headers
- Input validation with Zod
- SQL injection prevention (Prisma ORM)
- XSS protection

See [SECURITY.md](./docs/SECURITY.md) for detailed security guidelines.

---

## 🤝 Contributing

Please read [CONTRIBUTING.md](./docs/CONTRIBUTING.md) for:
- Code standards
- Commit message format
- Pull request process
- Testing guidelines

---

## 📚 Documentation

- [MILESTONES.md](./docs/MILESTONES.md) - Development roadmap
- [TECHNICAL_ARCHITECTURE.md](./docs/TECHNICAL_ARCHITECTURE.md) - System architecture
- [SETUP_GUIDE.md](./docs/SETUP_GUIDE.md) - Detailed setup instructions
- [CONTRIBUTING.md](./docs/CONTRIBUTING.md) - Contribution guidelines
- [SECURITY.md](./docs/SECURITY.md) - Security policies

---

## 🛠️ Tech Stack

### Frontend
- Next.js 14 (App Router)
- TypeScript
- Tailwind CSS
- React Query
- Zustand
- Framer Motion

### Backend
- Node.js 18+
- Express.js
- TypeScript
- Prisma ORM
- PostgreSQL
- Redis
- JWT
- Winston (logging)
- Zod (validation)

### DevOps
- Docker & Docker Compose
- GitHub Actions (planned)

---

## 📄 License

MIT License - see [LICENSE](./LICENSE)

---

## 👏 Acknowledgments

Built following best practices from:
- Next.js documentation
- Prisma best practices
- Express.js security guidelines
- Neo-Brutalism design principles

---

**🚀 START MINING TOGETHER. START WITH MINEHUB.**
