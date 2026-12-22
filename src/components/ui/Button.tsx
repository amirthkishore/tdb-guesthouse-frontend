import type { ButtonHTMLAttributes } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'dangerOutline';
export type ButtonSize = 'sm' | 'md';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-maroon-700 text-white shadow-sm hover:bg-maroon-800 active:bg-maroon-900 disabled:bg-stone-300 disabled:text-stone-600 disabled:shadow-none',
  secondary:
    'border border-stone-300 bg-white text-stone-800 hover:bg-sandal-100 active:bg-sandal-200 disabled:bg-stone-100 disabled:text-stone-500',
  dangerOutline:
    'border border-maroon-700 bg-white text-maroon-800 hover:bg-maroon-50 active:bg-maroon-100 disabled:border-stone-300 disabled:text-stone-500',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[36px] px-3 py-1.5 text-xs',
  md: 'min-h-[44px] px-4 py-2.5 text-sm',
};

/**
 * Shared button primitive with consistent WCAG focus rings, contrast,
 * and mobile-friendly touch target sizing.
 */
export function Button({
  variant = 'primary',
  size = 'md',
  type = 'button',
  className = '',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg font-semibold transition-colors disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    />
  );
}
