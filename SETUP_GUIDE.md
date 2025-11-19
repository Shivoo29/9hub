# 🛠️ MINEHUB DEVELOPMENT SETUP GUIDE

## 📋 TABLE OF CONTENTS

1. [Prerequisites](#prerequisites)
2. [Environment Setup](#environment-setup)
3. [Project Installation](#project-installation)
4. [Database Setup](#database-setup)
5. [Frontend Setup](#frontend-setup)
6. [Backend Setup](#backend-setup)
7. [Blockchain Setup](#blockchain-setup)
8. [Kernel Module Setup](#kernel-module-setup)
9. [Docker Setup](#docker-setup)
10. [Troubleshooting](#troubleshooting)

---

## 🔧 PREREQUISITES

### **Required Software**

```bash
# Check your system versions
node --version    # Should be >= 18.x
python3 --version # Should be >= 3.10
psql --version    # Should be >= 14.x
redis-cli --version # Should be >= 7.0
docker --version  # Latest stable
git --version     # Latest stable
```

### **Install Node.js 18.x (if needed)**

#### **On Ubuntu/Debian:**
```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs
npm install -g npm@latest
```

#### **On macOS:**
```bash
brew install node@18
brew link node@18
```

#### **On Windows:**
Download from [nodejs.org](https://nodejs.org/)

---

### **Install Python 3.10+ (if needed)**

#### **On Ubuntu/Debian:**
```bash
sudo apt update
sudo apt install python3.10 python3.10-venv python3-pip
```

#### **On macOS:**
```bash
brew install python@3.10
```

#### **On Windows:**
Download from [python.org](https://python.org/)

---

### **Install PostgreSQL 14+**

#### **On Ubuntu/Debian:**
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

#### **On macOS:**
```bash
brew install postgresql@14
brew services start postgresql@14
```

#### **On Windows:**
Download from [postgresql.org](https://www.postgresql.org/download/windows/)

---

### **Install Redis**

#### **On Ubuntu/Debian:**
```bash
sudo apt install redis-server
sudo systemctl start redis
sudo systemctl enable redis
```

#### **On macOS:**
```bash
brew install redis
brew services start redis
```

#### **On Windows:**
Use [Windows Subsystem for Linux (WSL)](https://docs.microsoft.com/en-us/windows/wsl/install) or download from [redis.io](https://redis.io/download)

---

### **Install Docker & Docker Compose**

#### **On Ubuntu/Debian:**
```bash
# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker $USER

# Install Docker Compose
sudo apt install docker-compose-plugin
```

#### **On macOS:**
```bash
brew install --cask docker
```

#### **On Windows:**
Download [Docker Desktop](https://www.docker.com/products/docker-desktop)

Verify installation:
```bash
docker --version
docker compose version
```

---

### **Install Linux Kernel Headers (for Kernel Module)**

#### **On Ubuntu/Debian:**
```bash
sudo apt install linux-headers-$(uname -r) build-essential
```

#### **On Fedora/RHEL:**
```bash
sudo dnf install kernel-devel kernel-headers gcc make
```

**Note**: Kernel module development requires a Linux system. Use a VM if on Windows/Mac.

---

### **Install CUDA Toolkit (for GPU Support)**

#### **NVIDIA GPUs:**
```bash
# Download from https://developer.nvidia.com/cuda-downloads
# Or use package manager:
sudo apt install nvidia-cuda-toolkit

# Verify
nvcc --version
nvidia-smi
```

#### **AMD GPUs:**
```bash
# Install ROCm
sudo apt install rocm-hip-runtime rocm-dev
```

---

## 🚀 ENVIRONMENT SETUP

### **Step 1: Clone the Repository**

```bash
git clone https://github.com/yourusername/minehub.git
cd minehub
```

### **Step 2: Create Environment Files**

Create `.env` files for each component:

#### **Frontend (.env.local)**
```bash
cd frontend
cp .env.example .env.local
```

Edit `.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_WS_URL=ws://localhost:8000
NEXT_PUBLIC_CHAIN_ID=80001
NEXT_PUBLIC_CONTRACT_ADDRESS=0x...
```

#### **Backend (.env)**
```bash
cd ../backend
cp .env.example .env
```

Edit `.env`:
```env
# Server
PORT=8000
NODE_ENV=development

# Database
DATABASE_URL=postgresql://minehub_user:password@localhost:5432/minehub_dev
REDIS_URL=redis://localhost:6379

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-this
JWT_EXPIRES_IN=7d
REFRESH_TOKEN_EXPIRES_IN=30d

# AWS (optional)
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
AWS_S3_BUCKET=minehub-uploads

# Email (optional)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password

# Blockchain
BLOCKCHAIN_RPC_URL=https://rpc-mumbai.maticvigil.com
PRIVATE_KEY=your-deployer-private-key
```

#### **Blockchain (.env)**
```bash
cd ../blockchain
cp .env.example .env
```

Edit `.env`:
```env
MUMBAI_RPC_URL=https://rpc-mumbai.maticvigil.com
POLYGON_RPC_URL=https://polygon-rpc.com
PRIVATE_KEY=your-private-key-for-deployment
ETHERSCAN_API_KEY=your-etherscan-api-key
```

---

## 💾 DATABASE SETUP

### **Step 1: Create PostgreSQL User and Database**

```bash
# Switch to postgres user
sudo -u postgres psql

# In PostgreSQL console:
CREATE USER minehub_user WITH PASSWORD 'password';
CREATE DATABASE minehub_dev OWNER minehub_user;
GRANT ALL PRIVILEGES ON DATABASE minehub_dev TO minehub_user;
\q
```

### **Step 2: Verify Connection**

```bash
psql -U minehub_user -d minehub_dev -h localhost
# Enter password when prompted
# Type \q to exit
```

### **Step 3: Run Database Migrations**

```bash
cd backend
npm install
npm run migrate
```

### **Step 4: Seed Database (Optional)**

```bash
npm run seed
```

This creates:
- Demo users
- Sample communities
- Test data

---

## 🎨 FRONTEND SETUP

### **Step 1: Install Dependencies**

```bash
cd frontend
npm install
```

### **Step 2: Verify Installation**

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### **Step 3: Build for Production (Test)**

```bash
npm run build
npm start
```

### **Common Issues:**

**Issue**: `Error: Cannot find module 'next'`
```bash
rm -rf node_modules package-lock.json
npm install
```

**Issue**: TypeScript errors
```bash
npm run type-check
```

---

## ⚙️ BACKEND SETUP

### **Step 1: Install Dependencies**

```bash
cd backend
npm install
```

### **Step 2: Run Migrations**

```bash
npm run migrate
```

### **Step 3: Start Development Server**

```bash
npm run dev
```

API should be running on [http://localhost:8000](http://localhost:8000)

### **Step 4: Verify API**

```bash
curl http://localhost:8000/health
# Should return: {"status":"ok"}
```

### **Step 5: Run Tests**

```bash
npm test
```

### **Step 6: Generate API Documentation**

```bash
npm run docs
```

Visit [http://localhost:8000/docs](http://localhost:8000/docs) for Swagger UI.

---

## ⛓️ BLOCKCHAIN SETUP

### **Step 1: Install Dependencies**

```bash
cd blockchain
npm install
```

### **Step 2: Compile Contracts**

```bash
npx hardhat compile
```

### **Step 3: Run Tests**

```bash
npx hardhat test
```

### **Step 4: Deploy to Local Network**

Terminal 1 (Start local blockchain):
```bash
npx hardhat node
```

Terminal 2 (Deploy contracts):
```bash
npx hardhat run scripts/deploy.js --network localhost
```

### **Step 5: Deploy to Mumbai Testnet**

Get testnet MATIC from [faucet](https://faucet.polygon.technology/):

```bash
npx hardhat run scripts/deploy.js --network mumbai
```

Save the contract addresses to frontend `.env.local`:
```env
NEXT_PUBLIC_CONTRACT_ADDRESS=0x...
```

### **Step 6: Verify Contracts on Polygonscan**

```bash
npx hardhat verify --network mumbai DEPLOYED_CONTRACT_ADDRESS
```

---

## 🔧 KERNEL MODULE SETUP

**⚠️ Warning**: Kernel module development is for Linux only!

### **Step 1: Install Build Tools**

```bash
cd kernel-module
sudo apt install linux-headers-$(uname -r) build-essential
```

### **Step 2: Build the Module**

```bash
make
```

### **Step 3: Load the Module**

```bash
sudo insmod minehub.ko
```

### **Step 4: Verify Module is Loaded**

```bash
lsmod | grep minehub
dmesg | tail -20
```

### **Step 5: Test Module**

```bash
make test
```

### **Step 6: Unload Module**

```bash
sudo rmmod minehub
```

### **Development Workflow:**

```bash
# Make changes to code
vim src/driver.c

# Rebuild
make clean && make

# Reload module
sudo rmmod minehub
sudo insmod minehub.ko

# Check logs
dmesg | tail -20
```

---

## 🐋 DOCKER SETUP

### **Step 1: Build All Images**

```bash
# From project root
docker compose build
```

### **Step 2: Start All Services**

```bash
docker compose up -d
```

### **Step 3: Verify Services**

```bash
docker compose ps
```

Should show:
- frontend (port 3000)
- backend (port 8000)
- db (port 5432)
- redis (port 6379)

### **Step 4: View Logs**

```bash
# All services
docker compose logs -f

# Specific service
docker compose logs -f backend
```

### **Step 5: Stop Services**

```bash
docker compose down
```

### **Step 6: Reset Everything**

```bash
docker compose down -v  # Removes volumes
docker system prune -a  # Cleans up images
```

---

## 🔌 MINING DAEMON SETUP

### **Step 1: Create Virtual Environment**

```bash
cd mining-daemon
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

### **Step 2: Install Dependencies**

```bash
pip install -r requirements.txt
```

### **Step 3: Configure Mining Engines**

Download mining software:
```bash
# XMRig (Monero)
wget https://github.com/xmrig/xmrig/releases/download/v6.20.0/xmrig-6.20.0-linux-x64.tar.gz
tar -xzf xmrig-6.20.0-linux-x64.tar.gz
mv xmrig-6.20.0 bin/xmrig

# T-Rex (Ethereum)
wget https://github.com/trex-miner/T-Rex/releases/download/0.26.8/t-rex-0.26.8-linux.tar.gz
tar -xzf t-rex-0.26.8-linux.tar.gz
mv t-rex bin/t-rex
```

### **Step 4: Configure Daemon**

Edit `config.yaml`:
```yaml
backend_url: "http://localhost:8000"
kernel_module_path: "/dev/minehub"
mining_engines:
  xmrig:
    path: "./bin/xmrig/xmrig"
  t-rex:
    path: "./bin/t-rex/t-rex"
```

### **Step 5: Run Daemon**

```bash
python src/daemon.py
```

---

## 🧪 RUNNING TESTS

### **Run All Tests**

```bash
# From project root
npm run test:all
```

### **Run Specific Tests**

```bash
# Frontend
cd frontend && npm test

# Backend
cd backend && npm test

# Smart contracts
cd blockchain && npx hardhat test

# E2E tests
cd frontend && npm run test:e2e
```

### **Test Coverage**

```bash
# Frontend
cd frontend && npm run test:coverage

# Backend
cd backend && npm run test:coverage
```

---

## 🐛 TROUBLESHOOTING

### **Issue: Port Already in Use**

```bash
# Find process using port
sudo lsof -i :3000  # or :8000, :5432, etc.

# Kill process
kill -9 <PID>

# Or change port in .env
```

### **Issue: Database Connection Failed**

```bash
# Check if PostgreSQL is running
sudo systemctl status postgresql

# Restart PostgreSQL
sudo systemctl restart postgresql

# Check connection
psql -U minehub_user -d minehub_dev -h localhost
```

### **Issue: Redis Connection Failed**

```bash
# Check if Redis is running
redis-cli ping
# Should return: PONG

# Start Redis
sudo systemctl start redis
```

### **Issue: Module Import Errors (Python)**

```bash
# Ensure virtual environment is activated
source venv/bin/activate

# Reinstall dependencies
pip install -r requirements.txt --force-reinstall
```

### **Issue: Kernel Module Won't Load**

```bash
# Check kernel version
uname -r

# Install correct headers
sudo apt install linux-headers-$(uname -r)

# Check for errors
dmesg | tail -50

# Rebuild module
cd kernel-module
make clean && make
```

### **Issue: Docker Containers Won't Start**

```bash
# Check logs
docker compose logs

# Remove orphan containers
docker compose down --remove-orphans

# Rebuild images
docker compose build --no-cache
```

---

## 📚 ADDITIONAL RESOURCES

### **Documentation**
- [Next.js Docs](https://nextjs.org/docs)
- [Express Docs](https://expressjs.com/)
- [PostgreSQL Docs](https://www.postgresql.org/docs/)
- [Hardhat Docs](https://hardhat.org/docs)
- [Linux Kernel Module Programming Guide](https://tldp.org/LDP/lkmpg/2.6/html/)

### **Tools**
- [Postman](https://www.postman.com/) - API testing
- [DBeaver](https://dbeaver.io/) - Database GUI
- [MetaMask](https://metamask.io/) - Crypto wallet
- [VS Code](https://code.visualstudio.com/) - Code editor

### **Communities**
- Discord: discord.gg/minehub
- GitHub Discussions: github.com/minehub/discussions
- Stack Overflow: [minehub] tag

---

## ✅ CHECKLIST

Before you start coding, ensure:

- [ ] All prerequisites installed and verified
- [ ] Repository cloned and environment files created
- [ ] PostgreSQL and Redis running
- [ ] Frontend runs on localhost:3000
- [ ] Backend runs on localhost:8000
- [ ] Tests pass (`npm test` in frontend & backend)
- [ ] Smart contracts compile successfully
- [ ] Docker containers start without errors
- [ ] Kernel module loads (Linux only)
- [ ] Mining daemon configured

---

**🎉 You're all set! Start coding with Milestone 0.1 from MILESTONES.md**

If you encounter any issues not covered here, check:
1. GitHub Issues
2. Discord #help channel
3. Stack Overflow

Happy coding! 🚀
