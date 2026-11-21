import React from 'react';
import { twMerge } from 'tailwind-merge';

type Variant = 'green' | 'blue' | 'yellow' | 'red' | 'white' | 'dark';
type Size = 'sm' | 'md' | 'lg' | 'icon';

interface BlockButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

const VARIANTS: Record<Variant, string> = {
  green: 'bg-rgreen text-white',
  blue: 'bg-rblue text-white',
  yellow: 'bg-ryellow text-ink',
  red: 'bg-rred text-white',
  white: 'bg-white text-ink',
  dark: 'bg-ink text-white'
};

const SIZES: Record<Size, string> = {
  sm: 'h-9 px-3 text-sm gap-1.5 rounded-lg',
  md: 'h-12 px-5 text-base gap-2 rounded-xl',
  lg: 'h-16 px-8 text-2xl gap-3 rounded-2xl',
  icon: 'h-11 w-11 rounded-xl'
};

export function BlockButton({ variant = 'white', size = 'md', className, children, type = 'button', ...rest }: BlockButtonProps) {
  return (
    <button
      type={type}
      className={twMerge(
        'inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap border-[3px] border-ink font-display font-semibold shadow-block',
        'transition-[transform,box-shadow,filter] duration-100 ease-out hover:brightness-105',
        'active:translate-y-[3px] active:shadow-block-sm',
        'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-ink',
        'disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:brightness-100 disabled:active:translate-y-0 disabled:active:shadow-block',
        VARIANTS[variant],
        SIZES[size],
        className
      )}
      {...rest}>
      
      {children}
    </button>);

}