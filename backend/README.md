# MineHub Backend API

This is the backend API server for MineHub, built with Node.js, Express, TypeScript, and PostgreSQL.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Set up environment variables:
```bash
cp .env.example .env
# Edit .env with your configuration
```

3. Set up the database:
```bash
npm run migrate
```

4. Start development server:
```bash
npm run dev
```

## Available Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm test` - Run tests
- `npm run lint` - Lint code
- `npm run migrate` - Run database migrations
- `npm run db:seed` - Seed database with sample data

## API Documentation

### Authentication

- `POST /api/v1/auth/signup` - Register new user
- `POST /api/v1/auth/login` - Login user
- `POST /api/v1/auth/refresh` - Refresh access token
- `POST /api/v1/auth/logout` - Logout user
- `GET /api/v1/auth/me` - Get current user
- `POST /api/v1/auth/forgot-password` - Request password reset
- `POST /api/v1/auth/reset-password` - Reset password

### Communities

- `GET /api/v1/communities` - List all communities
- `POST /api/v1/communities` - Create community (auth required)
- `GET /api/v1/communities/:id` - Get community details
- `PUT /api/v1/communities/:id` - Update community (owner only)
- `DELETE /api/v1/communities/:id` - Delete community (owner only)
- `POST /api/v1/communities/:id/join` - Join community (auth required)
- `POST /api/v1/communities/:id/leave` - Leave community (auth required)
- `GET /api/v1/communities/:id/members` - Get community members
- `GET /api/v1/communities/:id/stats` - Get community statistics

## Architecture

```
backend/
├── src/
│   ├── config/           # Configuration files
│   ├── controllers/      # Request handlers
│   ├── middleware/       # Express middleware
│   ├── routes/           # API routes
│   ├── schemas/          # Zod validation schemas
│   ├── services/         # Business logic
│   ├── utils/            # Utility functions
│   ├── app.ts            # Express app setup
│   └── server.ts         # Server entry point
├── prisma/
│   └── schema.prisma     # Database schema
└── package.json
```

## Technology Stack

- **Node.js** - Runtime
- **Express** - Web framework
- **TypeScript** - Type safety
- **Prisma** - ORM
- **PostgreSQL** - Database
- **Redis** - Caching
- **JWT** - Authentication
- **Zod** - Validation
- **Winston** - Logging
- **Jest** - Testing
