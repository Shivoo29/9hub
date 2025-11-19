import React from 'react';
import { cn } from '@/lib/utils';

export interface BrutalInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

const BrutalInput = React.forwardRef<HTMLInputElement, BrutalInputProps>(
  ({ className, label, error, helperText, type = 'text', ...props }, ref) => {
    const inputId = React.useId();

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="block mb-2 text-sm font-bold uppercase tracking-wider"
          >
            {label}
          </label>
        )}
        <input
          id={inputId}
          ref={ref}
          type={type}
          className={cn(
            'w-full px-4 py-3 border-brutal border-brutal-black bg-brutal-white font-ibm-plex-mono text-base',
            'focus:outline-none focus-visible:outline-brutal-black focus-visible:outline-offset-4',
            'disabled:opacity-50 disabled:cursor-not-allowed',
            error && 'border-brutal-red border-brutal-lg',
            className
          )}
          {...props}
        />
        {error && (
          <p className="mt-2 text-sm text-brutal-red font-bold">{error}</p>
        )}
        {helperText && !error && (
          <p className="mt-2 text-sm text-brutal-black opacity-70">{helperText}</p>
        )}
      </div>
    );
  }
);

BrutalInput.displayName = 'BrutalInput';

export default BrutalInput;
