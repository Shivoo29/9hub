'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import BrutalCard from '@/components/ui/BrutalCard';
import BrutalButton from '@/components/ui/BrutalButton';
import BrutalBadge from '@/components/ui/BrutalBadge';
import BrutalInput from '@/components/ui/BrutalInput';
import BrutalSelect from '@/components/ui/BrutalSelect';
import BrutalModal from '@/components/ui/BrutalModal';
import ActiveMiningSession from '@/components/mining/ActiveMiningSession';
import { apiClient } from '@/lib/api/client';
import { formatNumber, formatDateTime } from '@/lib/utils';

const createMiningRequestSchema = z.object({
  communityId: z.string().min(1, 'Please select a community'),
  requestedHashrate: z.coerce.number().positive('Hashrate must be positive'),
  durationMinutes: z.coerce.number().min(30, 'Minimum 30 minutes').max(1440, 'Maximum 24 hours'),
});

type CreateMiningRequestFormData = z.infer<typeof createMiningRequestSchema>;

export default function MinePage() {
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCommunity, setSelectedCommunity] = useState<any>(null);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<CreateMiningRequestFormData>({
    resolver: zodResolver(createMiningRequestSchema),
    defaultValues: {
      durationMinutes: 120,
      requestedHashrate: 100,
    },
  });

  // Fetch user's communities
  const { data: communitiesData } = useQuery({
    queryKey: ['communities'],
    queryFn: () => apiClient.getCommunities({ limit: 100 }),
  });

  // Fetch mining requests
  const { data: requestsData, isLoading } = useQuery({
    queryKey: ['mining-requests'],
    queryFn: () => apiClient.client.get('/mining').then(res => res.data),
  });

  // Fetch active requests (no polling - WebSocket will update)
  const { data: activeData } = useQuery({
    queryKey: ['active-mining'],
    queryFn: () => apiClient.client.get('/mining/active').then(res => res.data),
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => apiClient.client.post('/mining', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mining-requests'] });
      queryClient.invalidateQueries({ queryKey: ['active-mining'] });
      setIsModalOpen(false);
      reset();
    },
  });

  const startMutation = useMutation({
    mutationFn: (id: string) => apiClient.client.post(`/mining/${id}/start`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mining-requests'] });
      queryClient.invalidateQueries({ queryKey: ['active-mining'] });
    },
  });

  const stopMutation = useMutation({
    mutationFn: (id: string) => apiClient.client.post(`/mining/${id}/stop`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mining-requests'] });
      queryClient.invalidateQueries({ queryKey: ['active-mining'] });
    },
  });

  const communities = communitiesData?.data?.communities || [];
  const requests = requestsData?.data?.requests || [];
  const activeRequests = activeData?.data?.requests || [];

  const watchCommunityId = watch('communityId');
  const watchDuration = watch('durationMinutes');
  const watchHashrate = watch('requestedHashrate');

  // Find selected community for preview
  const previewCommunity = communities.find((c: any) => c.id === watchCommunityId);

  const onSubmit = async (data: CreateMiningRequestFormData) => {
    const community = communities.find((c: any) => c.id === data.communityId);
    if (!community) return;

    await createMutation.mutateAsync({
      communityId: data.communityId,
      cryptocurrency: community.cryptocurrency,
      requestedHashrate: data.requestedHashrate * 1_000_000_000, // Convert GH/s to H/s
      durationMinutes: data.durationMinutes,
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'success';
      case 'completed': return 'info';
      case 'failed': return 'danger';
      case 'cancelled': return 'warning';
      default: return 'default';
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-4xl font-black mb-2">MINING DASHBOARD</h1>
          <p className="text-lg">Request mining power from communities</p>
        </div>
        <BrutalButton
          variant="primary"
          size="lg"
          onClick={() => setIsModalOpen(true)}
        >
          + NEW MINING REQUEST
        </BrutalButton>
      </div>

      {/* Active Mining Sessions */}
      {activeRequests.length > 0 && (
        <div className="mb-8">
          <h2 className="text-2xl font-black mb-4">ACTIVE SESSIONS</h2>
          <div className="grid md:grid-cols-2 gap-6">
            {activeRequests.map((request: any) => (
              <ActiveMiningSession
                key={request.id}
                request={request}
                onStop={(id) => stopMutation.mutate(id)}
                isStopping={stopMutation.isPending}
              />
            ))}
          </div>
        </div>
      )}

      {/* All Mining Requests */}
      <div>
        <h2 className="text-2xl font-black mb-4">ALL REQUESTS</h2>

        {isLoading && (
          <div className="text-center py-12">
            <p className="text-xl font-black">LOADING...</p>
          </div>
        )}

        {!isLoading && requests.length === 0 && (
          <BrutalCard variant="shadowed">
            <div className="text-center py-12">
              <p className="text-xl font-black mb-4">NO MINING REQUESTS YET</p>
              <p className="mb-6">Create your first mining request to get started!</p>
              <BrutalButton variant="primary" onClick={() => setIsModalOpen(true)}>
                CREATE REQUEST
              </BrutalButton>
            </div>
          </BrutalCard>
        )}

        {!isLoading && requests.length > 0 && (
          <div className="space-y-4">
            {requests.map((request: any) => (
              <BrutalCard key={request.id} variant="bordered">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      <h3 className="text-xl font-black">{request.community.name}</h3>
                      <BrutalBadge variant={getStatusColor(request.status)}>
                        {request.status.toUpperCase()}
                      </BrutalBadge>
                    </div>

                    <div className="grid md:grid-cols-4 gap-4 mb-3">
                      <div>
                        <p className="text-xs font-bold mb-1">CRYPTOCURRENCY</p>
                        <p className="font-ibm-plex-mono">{request.cryptocurrency}</p>
                      </div>
                      <div>
                        <p className="text-xs font-bold mb-1">HASHRATE</p>
                        <p className="font-ibm-plex-mono">
                          {formatNumber(Number(request.requestedHashrate))}H/s
                        </p>
                      </div>
                      <div>
                        <p className="text-xs font-bold mb-1">DURATION</p>
                        <p className="font-ibm-plex-mono">{request.durationMinutes}m</p>
                      </div>
                      <div>
                        <p className="text-xs font-bold mb-1">MINED</p>
                        <p className="font-ibm-plex-mono">
                          {Number(request.totalMined).toFixed(8)}
                        </p>
                      </div>
                    </div>

                    <p className="text-xs opacity-70">
                      Created: {formatDateTime(request.createdAt)}
                    </p>
                  </div>

                  <div className="ml-4">
                    {request.status === 'pending' && (
                      <BrutalButton
                        variant="primary"
                        size="sm"
                        onClick={() => startMutation.mutate(request.id)}
                        disabled={startMutation.isPending}
                      >
                        START
                      </BrutalButton>
                    )}
                  </div>
                </div>
              </BrutalCard>
            ))}
          </div>
        )}
      </div>

      {/* Create Mining Request Modal */}
      <BrutalModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="CREATE MINING REQUEST"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <BrutalSelect
            label="Select Community"
            options={[
              { value: '', label: 'Choose a community...' },
              ...communities.map((c: any) => ({
                value: c.id,
                label: `${c.name} (${c.cryptocurrency})`,
              })),
            ]}
            error={errors.communityId?.message}
            {...register('communityId')}
          />

          <BrutalInput
            label="Requested Hashrate (GH/s)"
            type="number"
            step="1"
            min="1"
            placeholder="100"
            error={errors.requestedHashrate?.message}
            helperText="Amount of computing power you need"
            {...register('requestedHashrate')}
          />

          <BrutalInput
            label="Duration (minutes)"
            type="number"
            step="30"
            min="30"
            max="1440"
            placeholder="120"
            error={errors.durationMinutes?.message}
            helperText="How long you want to mine (30 min - 24 hours)"
            {...register('durationMinutes')}
          />

          {/* Preview */}
          {previewCommunity && (
            <div className="p-4 border-brutal border-brutal-black bg-brutal-yellow">
              <p className="text-sm font-bold mb-3">REQUEST PREVIEW:</p>
              <div className="space-y-2 text-sm font-ibm-plex-mono">
                <p>Community: {previewCommunity.name}</p>
                <p>Cryptocurrency: {previewCommunity.cryptocurrency}</p>
                <p>Hashrate: {watchHashrate || 0} GH/s</p>
                <p>Duration: {watchDuration || 0} minutes ({((watchDuration || 0) / 60).toFixed(1)}h)</p>
                <p className="pt-2 border-t-2 border-brutal-black font-bold">
                  Commission Rate: {(Number(previewCommunity.commissionRate) / 100).toFixed(2)}%
                </p>
              </div>
            </div>
          )}

          <div className="p-4 border-brutal border-brutal-black bg-brutal-blue text-brutal-white">
            <p className="text-xs font-bold">
              ⚠️ You will only be charged if mining is successful. Commission is deducted from mined crypto.
            </p>
          </div>

          <div className="flex gap-4">
            <BrutalButton
              type="button"
              variant="secondary"
              onClick={() => setIsModalOpen(false)}
              className="flex-1"
            >
              CANCEL
            </BrutalButton>
            <BrutalButton
              type="submit"
              variant="primary"
              disabled={createMutation.isPending}
              className="flex-1"
            >
              {createMutation.isPending ? 'CREATING...' : 'CREATE REQUEST'}
            </BrutalButton>
          </div>

          {createMutation.isError && (
            <div className="p-4 bg-brutal-red text-brutal-white border-brutal border-brutal-black">
              <p className="font-bold">
                {(createMutation.error as any)?.response?.data?.message || 'Failed to create request'}
              </p>
            </div>
          )}
        </form>
      </BrutalModal>
    </div>
  );
}
