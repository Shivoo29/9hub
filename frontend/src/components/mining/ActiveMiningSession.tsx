'use client';

import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import BrutalCard from '@/components/ui/BrutalCard';
import BrutalBadge from '@/components/ui/BrutalBadge';
import BrutalButton from '@/components/ui/BrutalButton';
import { formatNumber, formatDateTime } from '@/lib/utils';
import { useMiningUpdates } from '@/lib/websocket/useWebSocket';

interface ActiveMiningSessionProps {
  request: any;
  onStop: (id: string) => void;
  isStopping: boolean;
}

export default function ActiveMiningSession({
  request,
  onStop,
  isStopping,
}: ActiveMiningSessionProps) {
  const queryClient = useQueryClient();

  // Subscribe to WebSocket updates for this specific mining request
  const handleMiningUpdate = useCallback((data: any) => {
    console.log('Mining update received for request:', request.id, data);

    // Invalidate queries to refetch latest data
    queryClient.invalidateQueries({ queryKey: ['mining-requests'] });
    queryClient.invalidateQueries({ queryKey: ['active-mining'] });
  }, [queryClient, request.id]);

  useMiningUpdates(request.id, handleMiningUpdate);

  return (
    <BrutalCard variant="shadowed" className="bg-brutal-green">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-xl font-black mb-1">{request.community.name}</h3>
          <BrutalBadge variant="success">ACTIVE</BrutalBadge>
        </div>
        <BrutalButton
          variant="danger"
          size="sm"
          onClick={() => onStop(request.id)}
          disabled={isStopping}
        >
          {isStopping ? 'STOPPING...' : 'STOP'}
        </BrutalButton>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="border-brutal border-brutal-black p-3 bg-brutal-white">
          <p className="text-xs font-bold mb-1">HASHRATE</p>
          <p className="text-lg font-black font-ibm-plex-mono">
            {formatNumber(Number(request.requestedHashrate))}H/s
          </p>
        </div>
        <div className="border-brutal border-brutal-black p-3 bg-brutal-white">
          <p className="text-xs font-bold mb-1">MINED</p>
          <p className="text-lg font-black font-ibm-plex-mono">
            {Number(request.totalMined).toFixed(8)} {request.cryptocurrency}
          </p>
        </div>
      </div>

      <div className="text-sm">
        <p className="mb-1">
          <span className="font-bold">Started:</span> {formatDateTime(request.startedAt)}
        </p>
        <p>
          <span className="font-bold">Duration:</span> {request.durationMinutes} minutes
        </p>
      </div>
    </BrutalCard>
  );
}
