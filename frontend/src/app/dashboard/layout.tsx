'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/stores/authStore';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { isAuthenticated, user, logout } = useAuthStore();

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/auth/login');
    }
  }, [isAuthenticated, router]);

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen bg-brutal-white">
      {/* Navigation */}
      <nav className="border-b-brutal-lg border-brutal-black bg-brutal-yellow">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-20">
            <div className="flex items-center space-x-8">
              <h1 className="text-2xl font-black">MINEHUB</h1>
              <div className="hidden md:flex space-x-4">
                <a href="/dashboard" className="font-bold hover:underline">
                  DASHBOARD
                </a>
                <a href="/communities" className="font-bold hover:underline">
                  COMMUNITIES
                </a>
                <a href="/mine" className="font-bold hover:underline">
                  MINE
                </a>
                <a href="/lend" className="font-bold hover:underline">
                  LEND
                </a>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <span className="font-bold hidden sm:inline">
                {user?.username}
              </span>
              <button
                onClick={() => {
                  logout();
                  router.push('/');
                }}
                className="font-bold hover:underline"
              >
                LOGOUT
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main>{children}</main>
    </div>
  );
}
