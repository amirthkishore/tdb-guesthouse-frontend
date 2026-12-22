import { useEffect, useState } from 'react';
import {
  configureMockApi,
  getMockApiConfig,
  resetMockApi,
  subscribeMockApiConfig,
} from '../api/mockApi';
import { DEMO_DEVOTEE_PHONE } from '../api/seed';
import { useI18n } from '../i18n/I18nContext';
import { Button } from './ui/Button';

interface MockApiControlProps {
  onResetData: () => void;
}

/** Collapsed developer panel for testing network failures, post-commit drops, and resets. */
export function MockApiControl({ onResetData }: MockApiControlProps) {
  const { t } = useI18n();
  const [failurePercent, setFailurePercent] = useState(() =>
    Math.round(getMockApiConfig().failureRate * 100)
  );
  const [failAfterCommit, setFailAfterCommit] = useState(() =>
    getMockApiConfig().failNextBookingAfterCommit
  );

  // Stay synced when one-shot flags (like failNextBookingAfterCommit) auto-clear in mockApi.
  useEffect(() => {
    return subscribeMockApiConfig((next) => {
      setFailurePercent(Math.round(next.failureRate * 100));
      setFailAfterCommit(next.failNextBookingAfterCommit);
    });
  }, []);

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
      <details className="rounded-2xl border border-sandal-200 bg-white/80 text-sm text-stone-700">
        <summary className="cursor-pointer px-4 py-3 font-medium text-stone-800 hover:text-maroon-800">
          {t.mockControlsSummary(failurePercent)}
        </summary>
        <div className="flex flex-col gap-4 border-t border-sandal-200 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <label className="flex flex-1 flex-col gap-1.5 sm:max-w-xs">
            <span className="font-medium text-stone-800">
              {t.mockFailureRateLabel(failurePercent)}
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
            {t.mockDropAfterCommit}
          </label>
          <p className="text-xs text-stone-600">{t.mockControlsHint(DEMO_DEVOTEE_PHONE)}</p>
          <Button variant="secondary" size="sm" onClick={handleReset}>
            {t.btnResetDemoData}
          </Button>
        </div>
      </details>
    </footer>
  );
}
