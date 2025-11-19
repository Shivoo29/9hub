import React from 'react';
import { cn } from '@/lib/utils';

export interface BrutalBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info';
  children: React.ReactNode;
}

const BrutalBadge = React.forwardRef<HTMLSpanElement, BrutalBadgeProps>(
  ({ className, variant = 'default', children, ...props }, ref) => {
    const baseClasses = 'inline-block px-3 py-1 border-2 border-brutal-black font-bold text-xs uppercase tracking-wider';

    const variantClasses = {
      default: 'bg-brutal-white text-brutal-black',
      success: 'bg-brutal-green text-brutal-black',
      warning: 'bg-brutal-yellow text-brutal-black',
      danger: 'bg-brutal-red text-brutal-white',
      info: 'bg-brutal-blue text-brutal-white',
    };

    return (
      <span
        ref={ref}
        className={cn(baseClasses, variantClasses[variant], className)}
        {...props}
      >
        {children}
      </span>
    );
  }
);

BrutalBadge.displayName = 'BrutalBadge';

export default BrutalBadge;
