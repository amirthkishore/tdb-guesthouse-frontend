interface PageLoaderProps {
  message: string;
}

/** Accessible lightweight fallback shown while a lazy-loaded route or modal chunk downloads. */
export function PageLoader({ message }: PageLoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="rounded-2xl border border-surface-200 bg-white p-6 text-center shadow-sm"
    >
      <div
        aria-hidden="true"
        className="mx-auto mb-3 h-6 w-6 animate-spin rounded-full border-2 border-surface-200 border-t-brand-700 motion-reduce:animate-none"
      />
      <p className="text-sm font-medium text-stone-700">{message}</p>
    </div>
  );
}
