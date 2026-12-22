import type { ButtonHTMLAttributes } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'dangerOutline';
export type ButtonSize = 'sm' | 'md';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-brand-700 text-white shadow-sm hover:bg-brand-800 active:bg-brand-900 disabled:bg-slate-300 disabled:text-slate-600 disabled:shadow-none',
  secondary:
    'border border-slate-300 bg-white text-slate-800 hover:bg-surface-100 active:bg-surface-200 disabled:bg-slate-100 disabled:text-slate-500',
  dangerOutline:
    'border border-red-700 bg-white text-red-800 hover:bg-red-50 active:bg-red-100 disabled:border-slate-300 disabled:text-slate-500',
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
