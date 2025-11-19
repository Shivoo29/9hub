'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/stores/authStore';
import { useWebSocket } from '@/lib/websocket/useWebSocket';
import { disconnectWebSocket } from '@/lib/websocket/client';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { isAuthenticated, user, logout } = useAuthStore();
  const [wsConnected, setWsConnected] = useState(false);

  // Initialize WebSocket connection
  useWebSocket({
    enabled: isAuthenticated,
    onConnect: () => setWsConnected(true),
    onDisconnect: () => setWsConnected(false),
  });

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/auth/login');
    }
  }, [isAuthenticated, router]);

  const handleLogout = () => {
    disconnectWebSocket();
    logout();
    router.push('/');
  };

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
              {wsConnected && (
                <span className="text-xs bg-brutal-green px-2 py-1 border-2 border-brutal-black font-bold">
                  LIVE
                </span>
              )}
              <button
                onClick={handleLogout}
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
