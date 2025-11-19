'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import BrutalButton from '@/components/ui/BrutalButton';
import BrutalCard from '@/components/ui/BrutalCard';
import BrutalInput from '@/components/ui/BrutalInput';
import { apiClient } from '@/lib/api/client';

const forgotPasswordSchema = z.object({
  email: z.string().email('Invalid email address'),
});

type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>;

export default function ForgotPasswordPage() {
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const onSubmit = async (data: ForgotPasswordFormData) => {
    try {
      setError(null);
      setIsLoading(true);

      await apiClient.client.post('/auth/forgot-password', data);
      setSuccess(true);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to send reset email. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  if (success) {
    return (
      <main className="min-h-screen bg-brutal-blue flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <BrutalCard variant="shadowed">
            <div className="text-center">
              <div className="mb-6">
                <div className="w-16 h-16 bg-brutal-green border-brutal border-brutal-black mx-auto flex items-center justify-center">
                  <span className="text-4xl">✓</span>
                </div>
              </div>
              <h1 className="text-3xl font-black mb-4">CHECK YOUR EMAIL</h1>
              <p className="text-base mb-8">
                If an account exists with that email, we've sent you a password reset link.
              </p>
              <Link href="/auth/login">
                <BrutalButton variant="primary" className="w-full">
                  BACK TO LOGIN
                </BrutalButton>
              </Link>
            </div>
          </BrutalCard>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-brutal-blue flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <BrutalCard variant="shadowed">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-4xl font-black mb-2">FORGOT PASSWORD</h1>
            <p className="text-base">Enter your email to reset your password</p>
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
              label="Email"
              type="email"
              placeholder="your@email.com"
              error={errors.email?.message}
              {...register('email')}
            />

            <BrutalButton
              type="submit"
              variant="primary"
              className="w-full"
              disabled={isLoading}
            >
              {isLoading ? 'SENDING...' : 'SEND RESET LINK'}
            </BrutalButton>
          </form>

          {/* Back to Login */}
          <div className="mt-8 text-center">
            <Link href="/auth/login" className="text-sm font-bold hover:underline">
              ← Back to login
            </Link>
          </div>
        </BrutalCard>
      </div>
    </main>
  );
}
