import React from 'react';
import { cn } from '@/lib/utils';

export interface BrutalButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'success';
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
}

const BrutalButton = React.forwardRef<HTMLButtonElement, BrutalButtonProps>(
  ({ className, variant = 'primary', size = 'md', children, disabled, ...props }, ref) => {
    const baseClasses = 'font-bold uppercase tracking-wider border-brutal border-brutal-black shadow-brutal transition-all duration-75 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:outline-brutal-black focus-visible:outline-offset-4';

    const variantClasses = {
      primary: 'bg-brutal-yellow text-brutal-black hover:translate-x-1 hover:translate-y-1 hover:shadow-brutal-sm active:translate-x-2 active:translate-y-2 active:shadow-none',
      secondary: 'bg-brutal-white text-brutal-black hover:translate-x-1 hover:translate-y-1 hover:shadow-brutal-sm active:translate-x-2 active:translate-y-2 active:shadow-none',
      danger: 'bg-brutal-red text-brutal-white hover:translate-x-1 hover:translate-y-1 hover:shadow-brutal-sm active:translate-x-2 active:translate-y-2 active:shadow-none',
      success: 'bg-brutal-green text-brutal-black hover:translate-x-1 hover:translate-y-1 hover:shadow-brutal-sm active:translate-x-2 active:translate-y-2 active:shadow-none',
    };

    const sizeClasses = {
      sm: 'px-4 py-2 text-sm',
      md: 'px-8 py-4 text-base',
      lg: 'px-12 py-6 text-lg',
    };

    return (
      <button
        ref={ref}
        className={cn(
          baseClasses,
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        disabled={disabled}
        {...props}
      >
        {children}
      </button>
    );
  }
);

BrutalButton.displayName = 'BrutalButton';

export default BrutalButton;
