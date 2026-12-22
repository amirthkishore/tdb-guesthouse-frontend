import { Button } from './Button';
import { AlertCircleIcon } from './Icons';

interface AlertBannerProps {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  compact?: boolean;
}

/**
 * Accessible error banner (`role="alert"`) shared across filters, room loading,
 * booking submission, and cancellation rollbacks.
 */
export function AlertBanner({
  message,
  actionLabel,
  onAction,
  compact = false,
}: AlertBannerProps) {
  return (
    <div
      role="alert"
      className={`rounded-xl border border-maroon-200 bg-maroon-50 ${
        compact ? 'px-3 py-2.5' : 'p-4'
      }`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p
          className={`flex items-start gap-2 font-medium text-maroon-900 ${
            compact ? 'text-xs' : 'text-sm'
          }`}
        >
          <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-maroon-700" />
          <span>{message}</span>
        </p>
        {actionLabel && onAction ? (
          <Button size="sm" onClick={onAction}>
            {actionLabel}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
