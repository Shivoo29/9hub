'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import BrutalCard from '@/components/ui/BrutalCard';
import BrutalButton from '@/components/ui/BrutalButton';
import BrutalBadge from '@/components/ui/BrutalBadge';
import { apiClient } from '@/lib/api/client';
import { useAuthStore } from '@/lib/stores/authStore';
import { formatNumber, formatDateTime } from '@/lib/utils';

export default function CommunityDetailPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, isAuthenticated } = useAuthStore();
  const communityId = params.id as string;
  const [activeTab, setActiveTab] = useState<'overview' | 'members' | 'stats'>('overview');

  const { data, isLoading, error } = useQuery({
    queryKey: ['community', communityId],
    queryFn: () => apiClient.getCommunity(communityId),
  });

  const { data: statsData } = useQuery({
    queryKey: ['community-stats', communityId],
    queryFn: () => apiClient.getCommunityStats(communityId),
    enabled: activeTab === 'stats',
  });

  const joinMutation = useMutation({
    mutationFn: () => apiClient.joinCommunity(communityId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['community', communityId] });
    },
  });

  const leaveMutation = useMutation({
    mutationFn: () => apiClient.leaveCommunity(communityId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['community', communityId] });
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-brutal-white flex items-center justify-center">
        <p className="text-3xl font-black">LOADING...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-brutal-white flex items-center justify-center">
        <div className="text-center">
          <p className="text-3xl font-black text-brutal-red mb-4">COMMUNITY NOT FOUND</p>
          <BrutalButton variant="primary" onClick={() => router.push('/communities')}>
            BACK TO COMMUNITIES
          </BrutalButton>
        </div>
      </div>
    );
  }

  const community = data.data.community;
  const isOwner = user?.id === community.ownerId;
  const isMember = community.members.some((m: any) => m.userId === user?.id);

  return (
    <div className="min-h-screen bg-brutal-white">
      {/* Hero Section */}
      <section className="border-b-brutal-lg border-brutal-black bg-brutal-cyan py-12">
        <div className="container mx-auto px-4">
          <div className="flex justify-between items-start mb-6">
            <div>
              <div className="flex items-center gap-4 mb-4">
                <h1 className="text-5xl font-black">{community.name}</h1>
                {community.isVerified && (
                  <BrutalBadge variant="success">✓ VERIFIED</BrutalBadge>
                )}
              </div>
              <p className="text-xl mb-4">
                {community.description || 'No description provided'}
              </p>
              <div className="flex gap-2">
                <BrutalBadge variant="info">{community.cryptocurrency}</BrutalBadge>
                <BrutalBadge variant="default">
                  Owner: {community.owner.username}
                </BrutalBadge>
              </div>
            </div>

            {isAuthenticated && !isOwner && (
              <div>
                {isMember ? (
                  <BrutalButton
                    variant="danger"
                    onClick={() => leaveMutation.mutate()}
                    disabled={leaveMutation.isPending}
                  >
                    {leaveMutation.isPending ? 'LEAVING...' : 'LEAVE COMMUNITY'}
                  </BrutalButton>
                ) : (
                  <BrutalButton
                    variant="primary"
                    onClick={() => joinMutation.mutate()}
                    disabled={joinMutation.isPending}
                  >
                    {joinMutation.isPending ? 'JOINING...' : 'JOIN COMMUNITY'}
                  </BrutalButton>
                )}
              </div>
            )}

            {isOwner && (
              <BrutalButton
                variant="secondary"
                onClick={() => router.push(`/communities/${communityId}/edit`)}
              >
                EDIT COMMUNITY
              </BrutalButton>
            )}
          </div>

          {/* Quick Stats */}
          <div className="grid md:grid-cols-4 gap-4">
            <div className="border-brutal border-brutal-black p-4 bg-brutal-yellow">
              <p className="text-xs font-bold mb-1">MEMBERS</p>
              <p className="text-3xl font-black font-ibm-plex-mono">
                {community.memberCount}
              </p>
            </div>
            <div className="border-brutal border-brutal-black p-4 bg-brutal-green">
              <p className="text-xs font-bold mb-1">TOTAL HASHRATE</p>
              <p className="text-2xl font-black font-ibm-plex-mono">
                {formatNumber(Number(community.totalHashrate))}H/s
              </p>
            </div>
            <div className="border-brutal border-brutal-black p-4 bg-brutal-white">
              <p className="text-xs font-bold mb-1">COMMISSION RATE</p>
              <p className="text-3xl font-black font-ibm-plex-mono">
                {(Number(community.commissionRate) / 100).toFixed(2)}%
              </p>
            </div>
            <div className="border-brutal border-brutal-black p-4 bg-brutal-blue text-brutal-white">
              <p className="text-xs font-bold mb-1">CREATED</p>
              <p className="text-lg font-black font-ibm-plex-mono">
                {new Date(community.createdAt).toLocaleDateString()}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Tabs */}
      <section className="border-b-brutal border-brutal-black bg-brutal-white">
        <div className="container mx-auto px-4">
          <div className="flex gap-4 py-4">
            <button
              onClick={() => setActiveTab('overview')}
              className={`px-6 py-2 font-bold uppercase ${
                activeTab === 'overview'
                  ? 'bg-brutal-yellow border-brutal border-brutal-black'
                  : 'hover:bg-brutal-white'
              }`}
            >
              OVERVIEW
            </button>
            <button
              onClick={() => setActiveTab('members')}
              className={`px-6 py-2 font-bold uppercase ${
                activeTab === 'members'
                  ? 'bg-brutal-yellow border-brutal border-brutal-black'
                  : 'hover:bg-brutal-white'
              }`}
            >
              MEMBERS ({community.memberCount})
            </button>
            <button
              onClick={() => setActiveTab('stats')}
              className={`px-6 py-2 font-bold uppercase ${
                activeTab === 'stats'
                  ? 'bg-brutal-yellow border-brutal border-brutal-black'
                  : 'hover:bg-brutal-white'
              }`}
            >
              STATISTICS
            </button>
          </div>
        </div>
      </section>

      {/* Tab Content */}
      <section className="container mx-auto px-4 py-12">
        {activeTab === 'overview' && (
          <div className="max-w-4xl">
            <BrutalCard variant="shadowed">
              <h2 className="text-3xl font-black mb-6">ABOUT THIS COMMUNITY</h2>
              <p className="text-lg mb-6">
                {community.description || 'No detailed description available.'}
              </p>

              <div className="space-y-4">
                <div className="border-t-brutal border-brutal-black pt-4">
                  <p className="font-bold mb-2">CRYPTOCURRENCY:</p>
                  <p className="text-xl">{community.cryptocurrency}</p>
                </div>

                <div className="border-t-brutal border-brutal-black pt-4">
                  <p className="font-bold mb-2">COMMISSION STRUCTURE:</p>
                  <p>
                    Community owner receives {(Number(community.commissionRate) / 100).toFixed(2)}% of mined crypto,
                    remaining {(100 - Number(community.commissionRate) / 100).toFixed(2)}% goes to resource lenders
                  </p>
                </div>
              </div>
            </BrutalCard>
          </div>
        )}

        {activeTab === 'members' && (
          <div>
            <h2 className="text-3xl font-black mb-6">COMMUNITY MEMBERS</h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {community.members.map((member: any) => (
                <BrutalCard key={member.id}>
                  <div className="flex justify-between items-start mb-2">
                    <p className="text-xl font-black">{member.user.username}</p>
                    {member.role === 'owner' && (
                      <BrutalBadge variant="warning">OWNER</BrutalBadge>
                    )}
                  </div>
                  <p className="text-sm mb-2">
                    Reputation: {member.user.reputationScore}
                  </p>
                  <p className="text-xs opacity-70">
                    Joined: {formatDateTime(member.joinedAt)}
                  </p>
                </BrutalCard>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'stats' && statsData && (
          <div>
            <h2 className="text-3xl font-black mb-6">COMMUNITY STATISTICS</h2>
            <div className="grid md:grid-cols-3 gap-6">
              <BrutalCard variant="shadowed">
                <p className="text-sm font-bold mb-2">TOTAL MINED</p>
                <p className="text-3xl font-black font-ibm-plex-mono">
                  {statsData.data.stats.totalMined.toFixed(8)} {community.cryptocurrency}
                </p>
              </BrutalCard>

              <BrutalCard variant="shadowed">
                <p className="text-sm font-bold mb-2">TOTAL COMMISSION</p>
                <p className="text-3xl font-black font-ibm-plex-mono">
                  {statsData.data.stats.totalCommission.toFixed(8)} {community.cryptocurrency}
                </p>
              </BrutalCard>

              <BrutalCard variant="shadowed">
                <p className="text-sm font-bold mb-2">TOTAL HOURS</p>
                <p className="text-3xl font-black font-ibm-plex-mono">
                  {statsData.data.stats.totalHours.toFixed(2)}h
                </p>
              </BrutalCard>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
