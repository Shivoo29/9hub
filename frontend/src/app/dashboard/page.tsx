'use client';

import { useAuthStore } from '@/lib/stores/authStore';
import BrutalCard from '@/components/ui/BrutalCard';
import BrutalButton from '@/components/ui/BrutalButton';
import BrutalBadge from '@/components/ui/BrutalBadge';
import Link from 'next/link';

export default function DashboardPage() {
  const { user } = useAuthStore();

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Welcome Section */}
      <div className="mb-8">
        <h1 className="text-4xl font-black mb-4">
          WELCOME, {user?.username?.toUpperCase()}!
        </h1>
        <p className="text-lg">
          Ready to start mining or lending your resources?
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid md:grid-cols-4 gap-6 mb-8">
        <BrutalCard>
          <div className="text-center">
            <p className="text-sm font-bold mb-2">TOTAL EARNED</p>
            <p className="text-3xl font-black font-ibm-plex-mono">$0.00</p>
          </div>
        </BrutalCard>

        <BrutalCard>
          <div className="text-center">
            <p className="text-sm font-bold mb-2">ACTIVE SESSIONS</p>
            <p className="text-3xl font-black font-ibm-plex-mono">0</p>
          </div>
        </BrutalCard>

        <BrutalCard>
          <div className="text-center">
            <p className="text-sm font-bold mb-2">COMMUNITIES</p>
            <p className="text-3xl font-black font-ibm-plex-mono">0</p>
          </div>
        </BrutalCard>

        <BrutalCard>
          <div className="text-center">
            <p className="text-sm font-bold mb-2">REPUTATION</p>
            <p className="text-3xl font-black font-ibm-plex-mono">
              {user?.reputationScore || 0}
            </p>
          </div>
        </BrutalCard>
      </div>

      {/* Quick Actions */}
      <div className="grid md:grid-cols-2 gap-6 mb-8">
        <BrutalCard variant="shadowed">
          <div className="mb-4">
            <div className="w-16 h-16 bg-brutal-blue border-brutal border-brutal-black flex items-center justify-center mb-4">
              <span className="text-3xl">⚡</span>
            </div>
            <h2 className="text-2xl font-black mb-2">START MINING</h2>
            <p className="mb-4">
              Pool resources with communities to mine cryptocurrency together.
            </p>
            <Link href="/mine">
              <BrutalButton variant="primary">GO TO MINING</BrutalButton>
            </Link>
          </div>
        </BrutalCard>

        <BrutalCard variant="shadowed">
          <div className="mb-4">
            <div className="w-16 h-16 bg-brutal-green border-brutal border-brutal-black flex items-center justify-center mb-4">
              <span className="text-3xl">🖥️</span>
            </div>
            <h2 className="text-2xl font-black mb-2">LEND RESOURCES</h2>
            <p className="mb-4">
              Earn passive income by lending your idle computing power.
            </p>
            <Link href="/lend">
              <BrutalButton variant="success">START LENDING</BrutalButton>
            </Link>
          </div>
        </BrutalCard>
      </div>

      {/* Recent Activity */}
      <BrutalCard variant="shadowed">
        <h2 className="text-2xl font-black mb-6">RECENT ACTIVITY</h2>
        <div className="text-center py-12">
          <p className="text-lg mb-4">No recent activity</p>
          <p className="text-sm opacity-70">
            Start mining or lending to see your activity here
          </p>
        </div>
      </BrutalCard>
    </div>
  );
}
