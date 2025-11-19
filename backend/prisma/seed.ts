import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create demo users
  const password = await bcrypt.hash('TestPassword123!', 12);

  const user1 = await prisma.user.upsert({
    where: { email: 'alice@minehub.io' },
    update: {},
    create: {
      email: 'alice@minehub.io',
      username: 'alice_miner',
      passwordHash: password,
      isVerified: true,
      reputationScore: 100,
    },
  });

  const user2 = await prisma.user.upsert({
    where: { email: 'bob@minehub.io' },
    update: {},
    create: {
      email: 'bob@minehub.io',
      username: 'bob_lender',
      passwordHash: password,
      isVerified: true,
      reputationScore: 85,
    },
  });

  const user3 = await prisma.user.upsert({
    where: { email: 'charlie@minehub.io' },
    update: {},
    create: {
      email: 'charlie@minehub.io',
      username: 'charlie_owner',
      passwordHash: password,
      isVerified: true,
      reputationScore: 150,
    },
  });

  console.log('✅ Created demo users');
  console.log('   - alice@minehub.io / TestPassword123!');
  console.log('   - bob@minehub.io / TestPassword123!');
  console.log('   - charlie@minehub.io / TestPassword123!');

  // Create demo communities
  const community1 = await prisma.community.create({
    data: {
      name: 'Bitcoin Elite Miners',
      description: 'Professional Bitcoin mining community with over 5 years of experience. Join us to pool resources and maximize profits.',
      cryptocurrency: 'BTC',
      commissionRate: 500, // 5%
      ownerId: user3.id,
      isVerified: true,
      memberCount: 3,
      totalHashrate: BigInt('500000000000'), // 500 GH/s
    },
  });

  const community2 = await prisma.community.create({
    data: {
      name: 'Ethereum Pool Collective',
      description: 'Decentralized Ethereum mining for everyone. Fair commission, transparent operations.',
      cryptocurrency: 'ETH',
      commissionRate: 350, // 3.5%
      ownerId: user1.id,
      isVerified: true,
      memberCount: 2,
      totalHashrate: BigInt('750000000000'), // 750 GH/s
    },
  });

  const community3 = await prisma.community.create({
    data: {
      name: 'Monero Privacy Miners',
      description: 'Privacy-focused Monero mining community. CPU mining welcome!',
      cryptocurrency: 'XMR',
      commissionRate: 400, // 4%
      ownerId: user2.id,
      memberCount: 1,
      totalHashrate: BigInt('250000000000'), // 250 GH/s
    },
  });

  console.log('✅ Created demo communities');

  // Add members to communities
  await prisma.communityMember.createMany({
    data: [
      // Community 1 members
      { communityId: community1.id, userId: user3.id, role: 'owner' },
      { communityId: community1.id, userId: user1.id, role: 'member' },
      { communityId: community1.id, userId: user2.id, role: 'member' },

      // Community 2 members
      { communityId: community2.id, userId: user1.id, role: 'owner' },
      { communityId: community2.id, userId: user3.id, role: 'member' },

      // Community 3 members
      { communityId: community3.id, userId: user2.id, role: 'owner' },
    ],
  });

  console.log('✅ Added members to communities');

  // Create demo mining requests
  await prisma.miningRequest.createMany({
    data: [
      {
        requesterId: user1.id,
        communityId: community1.id,
        cryptocurrency: 'BTC',
        requestedHashrate: BigInt('100000000000'), // 100 GH/s
        durationMinutes: 120,
        status: 'completed',
        totalMined: 0.00045,
        commissionPaid: 0.0000225,
        createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 7 days ago
        startedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        completedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000 + 2 * 60 * 60 * 1000),
      },
      {
        requesterId: user3.id,
        communityId: community2.id,
        cryptocurrency: 'ETH',
        requestedHashrate: BigInt('200000000000'), // 200 GH/s
        durationMinutes: 240,
        status: 'active',
        totalMined: 0.0123,
        startedAt: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
      },
      {
        requesterId: user2.id,
        communityId: community3.id,
        cryptocurrency: 'XMR',
        requestedHashrate: BigInt('50000000000'), // 50 GH/s
        durationMinutes: 60,
        status: 'pending',
      },
    ],
  });

  console.log('✅ Created demo mining requests');

  // Create hardware profiles
  await prisma.hardwareProfile.createMany({
    data: [
      {
        userId: user1.id,
        cpuModel: 'AMD Ryzen 9 5950X',
        cpuCores: 16,
        gpuModel: 'NVIDIA RTX 3080',
        gpuVramMb: 10240,
        totalRamMb: 32768,
        maxSafeCpuPercent: 60,
        maxSafeGpuPercent: 75,
      },
      {
        userId: user2.id,
        cpuModel: 'Intel Core i9-12900K',
        cpuCores: 16,
        gpuModel: 'NVIDIA RTX 3090',
        gpuVramMb: 24576,
        totalRamMb: 64000,
        maxSafeCpuPercent: 70,
        maxSafeGpuPercent: 80,
      },
      {
        userId: user3.id,
        cpuModel: 'AMD Ryzen 7 5800X',
        cpuCores: 8,
        gpuModel: 'AMD RX 6800 XT',
        gpuVramMb: 16384,
        totalRamMb: 32768,
        maxSafeCpuPercent: 50,
        maxSafeGpuPercent: 70,
      },
    ],
  });

  console.log('✅ Created hardware profiles');

  console.log('\n🎉 Database seeding completed!');
  console.log('\n📝 You can now login with:');
  console.log('   Email: alice@minehub.io');
  console.log('   Password: TestPassword123!');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
