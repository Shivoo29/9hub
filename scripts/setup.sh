#!/bin/bash

# MineHub Setup Script
echo "🚀 Setting up MineHub Development Environment..."

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker first."
    exit 1
fi

# Check if Docker Compose is installed
if ! command -v docker compose &> /dev/null; then
    echo "❌ Docker Compose is not installed. Please install Docker Compose first."
    exit 1
fi

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    echo "📝 Creating .env file from template..."
    cp .env.example .env
    echo "✅ .env file created. Please update it with your configuration."
fi

# Start Docker containers
echo "🐳 Starting Docker containers..."
docker compose up -d postgres redis

# Wait for PostgreSQL to be ready
echo "⏳ Waiting for PostgreSQL to be ready..."
sleep 5

# Run database migrations
echo "📊 Running database migrations..."
cd backend
npm install
npx prisma migrate dev --name init
npx prisma generate
cd ..

echo "✅ Setup complete!"
echo ""
echo "📝 Next steps:"
echo "1. Update .env file with your configuration"
echo "2. Run 'docker compose up' to start all services"
echo "3. Frontend will be available at http://localhost:3000"
echo "4. Backend API will be available at http://localhost:8000"
echo ""
echo "🎉 Happy coding!"
