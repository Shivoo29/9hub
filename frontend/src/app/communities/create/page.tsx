'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import BrutalButton from '@/components/ui/BrutalButton';
import BrutalCard from '@/components/ui/BrutalCard';
import BrutalInput from '@/components/ui/BrutalInput';
import BrutalSelect from '@/components/ui/BrutalSelect';
import { apiClient } from '@/lib/api/client';

const createCommunitySchema = z.object({
  name: z
    .string()
    .min(3, 'Name must be at least 3 characters')
    .max(50, 'Name must be less than 50 characters')
    .regex(/^[a-zA-Z0-9\s-]+$/, 'Name contains invalid characters'),
  description: z.string().max(500, 'Description too long').optional(),
  cryptocurrency: z.enum(['BTC', 'ETH', 'XMR', 'LTC', 'RVN']),
  commissionRate: z.coerce
    .number()
    .min(0, 'Commission must be at least 0%')
    .max(50, 'Commission must be less than 50%'),
});

type CreateCommunityFormData = z.infer<typeof createCommunitySchema>;

export default function CreateCommunityPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<CreateCommunityFormData>({
    resolver: zodResolver(createCommunitySchema),
    defaultValues: {
      commissionRate: 5,
    },
  });

  const commissionRate = watch('commissionRate');

  const onSubmit = async (data: CreateCommunityFormData) => {
    try {
      setError(null);
      setIsLoading(true);

      // Convert percentage to basis points
      const commissionRateBasisPoints = data.commissionRate * 100;

      const response = await apiClient.createCommunity({
        ...data,
        commissionRate: commissionRateBasisPoints,
      });

      const communityId = response.data.community.id;
      router.push(`/communities/${communityId}`);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create community. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-brutal-purple">
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-2xl mx-auto">
          <BrutalCard variant="shadowed">
            {/* Header */}
            <div className="mb-8">
              <h1 className="text-4xl font-black mb-2">CREATE COMMUNITY</h1>
              <p className="text-base">
                Start your own mining community and invite others to join
              </p>
            </div>

            {/* Error Message */}
            {error && (
              <div className="mb-6 p-4 bg-brutal-red text-brutal-white border-brutal border-brutal-black">
                <p className="font-bold">{error}</p>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <BrutalInput
                label="Community Name"
                placeholder="Awesome Miners"
                error={errors.name?.message}
                {...register('name')}
              />

              <div>
                <label className="block mb-2 text-sm font-bold uppercase tracking-wider">
                  Description (Optional)
                </label>
                <textarea
                  className="w-full px-4 py-3 border-brutal border-brutal-black bg-brutal-white font-ibm-plex-mono text-base focus:outline-none focus-visible:outline-brutal-black focus-visible:outline-offset-4"
                  rows={4}
                  placeholder="Tell others about your community..."
                  {...register('description')}
                />
                {errors.description && (
                  <p className="mt-2 text-sm text-brutal-red font-bold">
                    {errors.description.message}
                  </p>
                )}
              </div>

              <BrutalSelect
                label="Cryptocurrency"
                options={[
                  { value: 'BTC', label: 'Bitcoin (BTC)' },
                  { value: 'ETH', label: 'Ethereum (ETH)' },
                  { value: 'XMR', label: 'Monero (XMR)' },
                  { value: 'LTC', label: 'Litecoin (LTC)' },
                  { value: 'RVN', label: 'Ravencoin (RVN)' },
                ]}
                error={errors.cryptocurrency?.message}
                {...register('cryptocurrency')}
              />

              <div>
                <BrutalInput
                  label="Commission Rate (%)"
                  type="number"
                  step="0.01"
                  min="0"
                  max="50"
                  placeholder="5"
                  error={errors.commissionRate?.message}
                  helperText="The percentage you'll earn from successful mining operations"
                  {...register('commissionRate')}
                />

                {/* Commission Preview */}
                <div className="mt-4 p-4 border-brutal border-brutal-black bg-brutal-yellow">
                  <p className="text-sm font-bold mb-2">COMMISSION BREAKDOWN:</p>
                  <div className="space-y-1 font-ibm-plex-mono text-sm">
                    <p>If members mine $1000 worth of crypto:</p>
                    <p>• Community owner gets: ${((commissionRate || 0) * 10).toFixed(2)}</p>
                    <p>• Lenders get: ${(((100 - (commissionRate || 0)) * 10)).toFixed(2)}</p>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-brutal-blue text-brutal-white border-brutal border-brutal-black">
                <p className="text-xs font-bold">
                  ⚠️ IMPORTANT: As a community owner, you'll be responsible for managing members,
                  setting fair commission rates, and maintaining the community's reputation.
                </p>
              </div>

              <div className="flex gap-4">
                <BrutalButton
                  type="button"
                  variant="secondary"
                  onClick={() => router.back()}
                  className="flex-1"
                >
                  CANCEL
                </BrutalButton>
                <BrutalButton
                  type="submit"
                  variant="primary"
                  disabled={isLoading}
                  className="flex-1"
                >
                  {isLoading ? 'CREATING...' : 'CREATE COMMUNITY'}
                </BrutalButton>
              </div>
            </form>
          </BrutalCard>
        </div>
      </div>
    </div>
  );
}
