import React from 'react';
import { cn } from '@/lib/utils';

export interface BrutalSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  helperText?: string;
  options: { value: string; label: string }[];
}

const BrutalSelect = React.forwardRef<HTMLSelectElement, BrutalSelectProps>(
  ({ className, label, error, helperText, options, ...props }, ref) => {
    const selectId = React.useId();

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={selectId}
            className="block mb-2 text-sm font-bold uppercase tracking-wider"
          >
            {label}
          </label>
        )}
        <div className="relative">
          <select
            id={selectId}
            ref={ref}
            className={cn(
              'w-full px-4 py-3 border-brutal border-brutal-black bg-brutal-white font-ibm-plex-mono text-base appearance-none',
              'focus:outline-none focus-visible:outline-brutal-black focus-visible:outline-offset-4',
              'disabled:opacity-50 disabled:cursor-not-allowed',
              error && 'border-brutal-red border-brutal-lg',
              className
            )}
            {...props}
          >
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
            <svg
              className="w-4 h-4 fill-brutal-black"
              viewBox="0 0 20 20"
            >
              <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
            </svg>
          </div>
        </div>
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

BrutalSelect.displayName = 'BrutalSelect';

export default BrutalSelect;
