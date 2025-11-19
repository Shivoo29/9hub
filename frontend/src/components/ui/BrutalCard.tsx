import React from 'react';
import { cn } from '@/lib/utils';

export interface BrutalCardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'bordered' | 'shadowed';
  children: React.ReactNode;
}

const BrutalCard = React.forwardRef<HTMLDivElement, BrutalCardProps>(
  ({ className, variant = 'shadowed', children, ...props }, ref) => {
    const baseClasses = 'bg-brutal-white';

    const variantClasses = {
      default: 'border-brutal border-brutal-black p-6',
      bordered: 'border-brutal-lg border-brutal-black p-8',
      shadowed: 'border-brutal-lg border-brutal-black shadow-brutal-lg p-8',
    };

    return (
      <div
        ref={ref}
        className={cn(baseClasses, variantClasses[variant], className)}
        {...props}
      >
        {children}
      </div>
    );
  }
);

BrutalCard.displayName = 'BrutalCard';

export default BrutalCard;
