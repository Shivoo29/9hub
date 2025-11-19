'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import BrutalCard from '@/components/ui/BrutalCard';
import BrutalButton from '@/components/ui/BrutalButton';
import BrutalBadge from '@/components/ui/BrutalBadge';
import BrutalInput from '@/components/ui/BrutalInput';
import BrutalSelect from '@/components/ui/BrutalSelect';
import { apiClient } from '@/lib/api/client';
import { formatNumber } from '@/lib/utils';

export default function LendPage() {
  const [lendingEnabled, setLendingEnabled] = useState(false);
  const [cpuPercent, setCpuPercent] = useState(50);
  const [gpuPercent, setGpuPercent] = useState(70);
  const [maxHoursPerDay, setMaxHoursPerDay] = useState(8);

  // Fetch user's hardware profile
  const { data: profileData } = useQuery({
    queryKey: ['hardware-profile'],
    queryFn: () => apiClient.client.get('/auth/me').then(res => res.data),
  });

  // Mock data for demonstration
  const mockStats = {
    totalEarned: 0.0234,
    todayEarned: 0.0012,
    hoursLent: 156.5,
    currentStatus: lendingEnabled ? 'active' : 'inactive',
    activeSessions: lendingEnabled ? 2 : 0,
  };

  const mockHardware = {
    cpu: 'AMD Ryzen 9 5950X',
    cpuCores: 16,
    cpuTemp: 62,
    cpuUsage: lendingEnabled ? 45 : 12,
    gpu: 'NVIDIA RTX 3080',
    gpuVram: 10240,
    gpuTemp: 68,
    gpuUsage: lendingEnabled ? 65 : 5,
    ram: 32768,
    ramUsage: lendingEnabled ? 18000 : 8000,
  };

  const handleToggleLending = () => {
    setLendingEnabled(!lendingEnabled);
    // In production, this would call an API to start/stop lending
  };

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-black mb-2">LENDER DASHBOARD</h1>
        <p className="text-lg">Earn passive income by lending your computing resources</p>
      </div>

      {/* Lending Status */}
      <div className="mb-8">
        <BrutalCard variant="shadowed" className={lendingEnabled ? 'bg-brutal-green' : 'bg-brutal-white'}>
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-3xl font-black mb-2">
                LENDING STATUS: {lendingEnabled ? 'ACTIVE' : 'INACTIVE'}
              </h2>
              <p className="text-base">
                {lendingEnabled
                  ? 'Your resources are currently being lent to miners'
                  : 'Configure your settings below to start lending'
                }
              </p>
            </div>
            <BrutalButton
              variant={lendingEnabled ? 'danger' : 'primary'}
              size="lg"
              onClick={handleToggleLending}
            >
              {lendingEnabled ? 'STOP LENDING' : 'START LENDING'}
            </BrutalButton>
          </div>
        </BrutalCard>
      </div>

      {/* Earnings Stats */}
      <div className="grid md:grid-cols-4 gap-6 mb-8">
        <BrutalCard variant="shadowed">
          <p className="text-sm font-bold mb-2">TOTAL EARNED</p>
          <p className="text-3xl font-black font-ibm-plex-mono mb-1">
            {mockStats.totalEarned.toFixed(4)} BTC
          </p>
          <p className="text-xs opacity-70">≈ ${(mockStats.totalEarned * 45000).toFixed(2)}</p>
        </BrutalCard>

        <BrutalCard variant="shadowed">
          <p className="text-sm font-bold mb-2">TODAY'S EARNINGS</p>
          <p className="text-3xl font-black font-ibm-plex-mono mb-1">
            {mockStats.todayEarned.toFixed(4)} BTC
          </p>
          <p className="text-xs opacity-70">≈ ${(mockStats.todayEarned * 45000).toFixed(2)}</p>
        </BrutalCard>

        <BrutalCard variant="shadowed">
          <p className="text-sm font-bold mb-2">HOURS LENT</p>
          <p className="text-3xl font-black font-ibm-plex-mono">
            {mockStats.hoursLent.toFixed(1)}h
          </p>
        </BrutalCard>

        <BrutalCard variant="shadowed">
          <p className="text-sm font-bold mb-2">ACTIVE SESSIONS</p>
          <p className="text-3xl font-black font-ibm-plex-mono">
            {mockStats.activeSessions}
          </p>
        </BrutalCard>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        {/* Configuration */}
        <div>
          <h2 className="text-2xl font-black mb-4">LENDING CONFIGURATION</h2>

          <BrutalCard variant="shadowed" className="space-y-6">
            <div>
              <label className="block text-sm font-bold mb-3">
                CPU USAGE LIMIT: {cpuPercent}%
              </label>
              <input
                type="range"
                min="0"
                max="100"
                value={cpuPercent}
                onChange={(e) => setCpuPercent(Number(e.target.value))}
                className="w-full h-2 bg-brutal-white border-brutal border-brutal-black"
                disabled={lendingEnabled}
              />
              <p className="text-xs mt-2 opacity-70">
                Maximum CPU resources to lend (recommended: 50-70%)
              </p>
            </div>

            <div>
              <label className="block text-sm font-bold mb-3">
                GPU USAGE LIMIT: {gpuPercent}%
              </label>
              <input
                type="range"
                min="0"
                max="100"
                value={gpuPercent}
                onChange={(e) => setGpuPercent(Number(e.target.value))}
                className="w-full h-2 bg-brutal-white border-brutal border-brutal-black"
                disabled={lendingEnabled}
              />
              <p className="text-xs mt-2 opacity-70">
                Maximum GPU resources to lend (recommended: 70-80%)
              </p>
            </div>

            <div>
              <label className="block text-sm font-bold mb-3">
                MAX HOURS PER DAY: {maxHoursPerDay}h
              </label>
              <input
                type="range"
                min="1"
                max="24"
                value={maxHoursPerDay}
                onChange={(e) => setMaxHoursPerDay(Number(e.target.value))}
                className="w-full h-2 bg-brutal-white border-brutal border-brutal-black"
                disabled={lendingEnabled}
              />
              <p className="text-xs mt-2 opacity-70">
                Maximum hours per day to lend resources
              </p>
            </div>

            <div className="pt-4 border-t-brutal border-brutal-black">
              <BrutalSelect
                label="Auto-start Schedule"
                options={[
                  { value: 'always', label: 'Always Available' },
                  { value: 'night', label: 'Night Only (10PM - 6AM)' },
                  { value: 'custom', label: 'Custom Schedule' },
                  { value: 'manual', label: 'Manual Only' },
                ]}
                disabled={lendingEnabled}
              />
            </div>

            <div className="p-4 border-brutal border-brutal-black bg-brutal-yellow">
              <p className="text-xs font-bold mb-2">ESTIMATED EARNINGS:</p>
              <p className="font-ibm-plex-mono text-sm">
                {cpuPercent}% CPU + {gpuPercent}% GPU × {maxHoursPerDay}h/day
                <br />
                ≈ 0.0012 BTC/day ≈ $54/day
              </p>
            </div>

            {lendingEnabled && (
              <div className="p-4 border-brutal border-brutal-black bg-brutal-blue text-brutal-white">
                <p className="text-xs font-bold">
                  ⚠️ Settings are locked while lending is active. Stop lending to make changes.
                </p>
              </div>
            )}
          </BrutalCard>
        </div>

        {/* Hardware Status */}
        <div>
          <h2 className="text-2xl font-black mb-4">HARDWARE STATUS</h2>

          <div className="space-y-4">
            {/* CPU Card */}
            <BrutalCard variant="shadowed">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-xl font-black mb-1">CPU</h3>
                  <p className="text-sm font-ibm-plex-mono">{mockHardware.cpu}</p>
                </div>
                <BrutalBadge variant={mockHardware.cpuTemp < 70 ? 'success' : 'warning'}>
                  {mockHardware.cpuTemp}°C
                </BrutalBadge>
              </div>

              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-xs font-bold mb-1">
                    <span>USAGE</span>
                    <span>{mockHardware.cpuUsage}%</span>
                  </div>
                  <div className="h-4 bg-brutal-white border-brutal border-brutal-black">
                    <div
                      className="h-full bg-brutal-blue transition-all"
                      style={{ width: `${mockHardware.cpuUsage}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="font-bold">Cores:</span> {mockHardware.cpuCores}
                  </div>
                  <div>
                    <span className="font-bold">Limit:</span> {cpuPercent}%
                  </div>
                </div>
              </div>
            </BrutalCard>

            {/* GPU Card */}
            <BrutalCard variant="shadowed">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-xl font-black mb-1">GPU</h3>
                  <p className="text-sm font-ibm-plex-mono">{mockHardware.gpu}</p>
                </div>
                <BrutalBadge variant={mockHardware.gpuTemp < 75 ? 'success' : 'warning'}>
                  {mockHardware.gpuTemp}°C
                </BrutalBadge>
              </div>

              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-xs font-bold mb-1">
                    <span>USAGE</span>
                    <span>{mockHardware.gpuUsage}%</span>
                  </div>
                  <div className="h-4 bg-brutal-white border-brutal border-brutal-black">
                    <div
                      className="h-full bg-brutal-green transition-all"
                      style={{ width: `${mockHardware.gpuUsage}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="font-bold">VRAM:</span> {mockHardware.gpuVram / 1024}GB
                  </div>
                  <div>
                    <span className="font-bold">Limit:</span> {gpuPercent}%
                  </div>
                </div>
              </div>
            </BrutalCard>

            {/* RAM Card */}
            <BrutalCard variant="shadowed">
              <h3 className="text-xl font-black mb-4">MEMORY (RAM)</h3>

              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-xs font-bold mb-1">
                    <span>USAGE</span>
                    <span>{((mockHardware.ramUsage / mockHardware.ram) * 100).toFixed(1)}%</span>
                  </div>
                  <div className="h-4 bg-brutal-white border-brutal border-brutal-black">
                    <div
                      className="h-full bg-brutal-yellow transition-all"
                      style={{ width: `${(mockHardware.ramUsage / mockHardware.ram) * 100}%` }}
                    />
                  </div>
                </div>

                <p className="text-sm">
                  <span className="font-bold">Total:</span>{' '}
                  {(mockHardware.ram / 1024).toFixed(0)}GB
                  {' '}
                  ({(mockHardware.ramUsage / 1024).toFixed(1)}GB used)
                </p>
              </div>
            </BrutalCard>

            {/* Safety Info */}
            <div className="p-4 border-brutal border-brutal-black bg-brutal-blue text-brutal-white">
              <p className="text-xs font-bold mb-2">🛡️ SAFETY FEATURES:</p>
              <ul className="text-xs space-y-1">
                <li>• Automatic temperature monitoring</li>
                <li>• Emergency shutdown at 85°C</li>
                <li>• Power consumption limits</li>
                <li>• Kernel-level resource isolation</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="mt-8">
        <h2 className="text-2xl font-black mb-4">RECENT ACTIVITY</h2>
        <BrutalCard variant="shadowed">
          <div className="text-center py-12">
            <p className="text-lg mb-2">No recent lending activity</p>
            <p className="text-sm opacity-70">
              {lendingEnabled
                ? 'Your resources are now available. Activity will appear here once miners start using them.'
                : 'Start lending to see your activity here'
              }
            </p>
          </div>
        </BrutalCard>
      </div>
    </div>
  );
}
