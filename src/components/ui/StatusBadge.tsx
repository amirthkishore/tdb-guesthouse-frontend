import type { ReactNode } from 'react';

export type BadgeTone = 'success' | 'warning' | 'danger' | 'neutral';

interface StatusBadgeProps {
  tone: BadgeTone;
  children: ReactNode;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  success: 'bg-emerald-100 text-emerald-900 ring-1 ring-inset ring-emerald-200',
  warning: 'bg-amber-100 text-amber-900 ring-1 ring-inset ring-amber-300',
  danger: 'bg-maroon-100 text-maroon-900 ring-1 ring-inset ring-maroon-200',
  neutral: 'bg-stone-200 text-stone-800 ring-1 ring-inset ring-stone-300',
};

/** Compact, high-contrast pill used for room and booking states. */
export function StatusBadge({ tone, children }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONE_CLASSES[tone]}`}
    >
      {children}
    </span>
  );
}
