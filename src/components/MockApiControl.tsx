import { useState } from 'react';
import {
  configureMockApi,
  getMockApiConfig,
  resetMockApi,
} from '../api/mockApi';

interface MockApiControlProps {
  onResetData: () => void;
}

export function MockApiControl({ onResetData }: MockApiControlProps) {
  const [failurePercent, setFailurePercent] = useState(() =>
    Math.round(getMockApiConfig().failureRate * 100)
  );
  const [failAfterCommit, setFailAfterCommit] = useState(() =>
    getMockApiConfig().failNextBookingAfterCommit
  );

  function handleFailureRateChange(value: number) {
    setFailurePercent(value);
    configureMockApi({ failureRate: value / 100 });
  }

  function handleFailAfterCommitChange(checked: boolean) {
    setFailAfterCommit(checked);
    configureMockApi({ failNextBookingAfterCommit: checked });
  }

  function handleReset() {
    resetMockApi();
    const nextConfig = getMockApiConfig();
    setFailurePercent(Math.round(nextConfig.failureRate * 100));
    setFailAfterCommit(nextConfig.failNextBookingAfterCommit);
    onResetData();
  }

  return (
    <footer className="mx-auto mt-10 max-w-5xl px-4 pb-8">
      <details className="rounded-xl border border-sandal-200 bg-white/80 text-sm text-stone-700">
        <summary className="cursor-pointer px-4 py-3 font-medium text-stone-800 hover:text-maroon-800">
          Mock Network Controls (Failure rate: {failurePercent}%)
        </summary>
        <div className="flex flex-col gap-4 border-t border-sandal-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <label className="flex flex-1 flex-col gap-1.5 sm:max-w-xs">
            <span className="font-medium text-stone-800">
              Simulated Failure Rate: {failurePercent}%
            </span>
            <input
              type="range"
              min={0}
              max={100}
              step={10}
              value={failurePercent}
              onChange={(event) => handleFailureRateChange(Number(event.target.value))}
              className="accent-maroon-700"
            />
          </label>
          <label className="flex items-center gap-2 text-xs font-medium text-stone-800">
            <input
              type="checkbox"
              checked={failAfterCommit}
              onChange={(event) => handleFailAfterCommitChange(event.target.checked)}
              className="h-4 w-4 accent-maroon-700"
            />
            Drop next booking response after commit
          </label>
          <p className="text-xs text-stone-600">
            Latency: 200–1500 ms (in-memory store). Sample phone for My Bookings: 9876543210.
          </p>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex shrink-0 items-center justify-center rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-800 hover:bg-stone-50"
          >
            Reset Demo Data
          </button>
        </div>
      </details>
    </footer>
  );
}
