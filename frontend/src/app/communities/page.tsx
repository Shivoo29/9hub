'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import BrutalCard from '@/components/ui/BrutalCard';
import BrutalButton from '@/components/ui/BrutalButton';
import BrutalBadge from '@/components/ui/BrutalBadge';
import BrutalInput from '@/components/ui/BrutalInput';
import BrutalSelect from '@/components/ui/BrutalSelect';
import { apiClient } from '@/lib/api/client';
import { formatNumber } from '@/lib/utils';

export default function CommunitiesPage() {
  const [search, setSearch] = useState('');
  const [cryptocurrency, setCryptocurrency] = useState('');
  const [sortBy, setSortBy] = useState('created');

  const { data, isLoading, error } = useQuery({
    queryKey: ['communities', { search, cryptocurrency, sortBy }],
    queryFn: () => apiClient.getCommunities({ search, cryptocurrency, sortBy, limit: 20 }),
  });

  const communities = data?.data?.communities || [];

  return (
    <div className="min-h-screen bg-brutal-white">
      {/* Header */}
      <section className="border-b-brutal-lg border-brutal-black bg-brutal-cyan py-12">
        <div className="container mx-auto px-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-5xl font-black mb-4">COMMUNITIES</h1>
              <p className="text-xl">
                Join a community and start pooling resources
              </p>
            </div>
            <Link href="/communities/create">
              <BrutalButton variant="primary" size="lg">
                CREATE COMMUNITY
              </BrutalButton>
            </Link>
          </div>
        </div>
      </section>

      {/* Filters */}
      <section className="border-b-brutal border-brutal-black bg-brutal-white py-6">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-4 gap-4">
            <div className="md:col-span-2">
              <BrutalInput
                placeholder="Search communities..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <BrutalSelect
              options={[
                { value: '', label: 'All Cryptocurrencies' },
                { value: 'BTC', label: 'Bitcoin' },
                { value: 'ETH', label: 'Ethereum' },
                { value: 'XMR', label: 'Monero' },
                { value: 'LTC', label: 'Litecoin' },
                { value: 'RVN', label: 'Ravencoin' },
              ]}
              value={cryptocurrency}
              onChange={(e) => setCryptocurrency(e.target.value)}
            />
            <BrutalSelect
              options={[
                { value: 'created', label: 'Newest' },
                { value: 'members', label: 'Most Members' },
                { value: 'hashrate', label: 'Highest Hashrate' },
                { value: 'commission', label: 'Lowest Commission' },
              ]}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            />
          </div>
        </div>
      </section>

      {/* Communities List */}
      <section className="container mx-auto px-4 py-12">
        {isLoading && (
          <div className="text-center py-20">
            <p className="text-2xl font-black">LOADING COMMUNITIES...</p>
          </div>
        )}

        {error && (
          <div className="text-center py-20">
            <p className="text-2xl font-black text-brutal-red">
              FAILED TO LOAD COMMUNITIES
            </p>
          </div>
        )}

        {!isLoading && !error && communities.length === 0 && (
          <div className="text-center py-20">
            <p className="text-2xl font-black mb-4">NO COMMUNITIES FOUND</p>
            <p className="mb-8">Be the first to create one!</p>
            <Link href="/communities/create">
              <BrutalButton variant="primary">CREATE COMMUNITY</BrutalButton>
            </Link>
          </div>
        )}

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {communities.map((community: any) => (
            <Link
              key={community.id}
              href={`/communities/${community.id}`}
            >
              <BrutalCard
                variant="shadowed"
                className="h-full hover:translate-x-1 hover:translate-y-1 hover:shadow-brutal transition-all cursor-pointer"
              >
                {/* Community Header */}
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-2xl font-black mb-2">{community.name}</h3>
                    <BrutalBadge variant="info">
                      {community.cryptocurrency}
                    </BrutalBadge>
                  </div>
                  {community.isVerified && (
                    <BrutalBadge variant="success">✓ VERIFIED</BrutalBadge>
                  )}
                </div>

                {/* Description */}
                <p className="text-sm mb-4 line-clamp-2">
                  {community.description || 'No description provided'}
                </p>

                {/* Stats Grid */}
                <div className="grid grid-cols-2 gap-2 mb-4">
                  <div className="border-brutal border-brutal-black p-2 bg-brutal-yellow">
                    <p className="text-xs font-bold">MEMBERS</p>
                    <p className="text-lg font-black font-ibm-plex-mono">
                      {community.memberCount}
                    </p>
                  </div>
                  <div className="border-brutal border-brutal-black p-2 bg-brutal-green">
                    <p className="text-xs font-bold">HASHRATE</p>
                    <p className="text-lg font-black font-ibm-plex-mono">
                      {formatNumber(Number(community.totalHashrate))}H/s
                    </p>
                  </div>
                </div>

                {/* Commission */}
                <div className="border-t-brutal border-brutal-black pt-4">
                  <p className="text-xs font-bold mb-1">COMMISSION RATE</p>
                  <p className="text-2xl font-black font-ibm-plex-mono">
                    {(Number(community.commissionRate) / 100).toFixed(2)}%
                  </p>
                </div>

                {/* Owner */}
                <div className="mt-4 text-xs">
                  <span className="font-bold">Owner:</span> {community.owner.username}
                </div>
              </BrutalCard>
            </Link>
          ))}
        </div>

        {/* Pagination info */}
        {data?.data && (
          <div className="mt-8 text-center">
            <p className="font-bold">
              Showing {communities.length} of {data.data.total} communities
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
