import { useState } from 'react';
import type { GuestHouse } from '../api/types';
import { useI18n } from '../i18n/I18nContext';
import { formatIstDate } from '../utils/datetime';

interface FilterBarProps {
  guestHouses: GuestHouse[];
  nightDates: string[];
  selectedGuestHouseId: string;
  selectedDate: string;
  loadingGuestHouses: boolean;
  guestHouseError: string | null;
  onSelectGuestHouse: (id: string) => void;
  onSelectDate: (date: string) => void;
  onRetryGuestHouses: () => void;
}

export function FilterBar({
  guestHouses,
  nightDates,
  selectedGuestHouseId,
  selectedDate,
  loadingGuestHouses,
  guestHouseError,
  onSelectGuestHouse,
  onSelectDate,
  onRetryGuestHouses,
}: FilterBarProps) {
  const { t, dateLocale } = useI18n();
  const [linkCopied, setLinkCopied] = useState(false);

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setLinkCopied(true);
      window.setTimeout(() => setLinkCopied(false), 2000);
    } catch {
      setLinkCopied(false);
    }
  }

  if (guestHouseError) {
    return (
      <section
        aria-label={t.filterSectionLabel}
        role="alert"
        className="rounded-xl border border-maroon-200 bg-maroon-50 p-4"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm font-medium text-maroon-800">{guestHouseError}</p>
          <button
            type="button"
            onClick={onRetryGuestHouses}
            className="inline-flex shrink-0 items-center justify-center rounded-lg bg-maroon-700 px-4 py-2 text-sm font-medium text-white hover:bg-maroon-800"
          >
            {t.retry}
          </button>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label={t.filterSectionLabel}
      className="rounded-xl border border-sandal-200 bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="guest-house-select"
            className="mb-1.5 block text-sm font-semibold text-stone-800"
          >
            {t.guestHouseLabel}
          </label>
          <select
            id="guest-house-select"
            value={selectedGuestHouseId}
            disabled={loadingGuestHouses || guestHouses.length === 0}
            onChange={(event) => onSelectGuestHouse(event.target.value)}
            className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 shadow-sm disabled:cursor-not-allowed disabled:bg-stone-100 disabled:text-stone-500"
          >
            {loadingGuestHouses ? (
              <option value="">{t.loadingGuestHouses}</option>
            ) : guestHouses.length === 0 ? (
              <option value="">{t.noGuestHouses}</option>
            ) : (
              guestHouses.map((gh) => (
                <option key={gh.id} value={gh.id}>
                  {gh.name} ({gh.distanceFromTemple})
                </option>
              ))
            )}
          </select>
        </div>

        <div>
          <label
            htmlFor="night-date-select"
            className="mb-1.5 block text-sm font-semibold text-stone-800"
          >
            {t.nightLabel}
          </label>
          <select
            id="night-date-select"
            value={selectedDate}
            disabled={nightDates.length === 0}
            onChange={(event) => onSelectDate(event.target.value)}
            className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 shadow-sm disabled:cursor-not-allowed disabled:bg-stone-100 disabled:text-stone-500"
          >
            {nightDates.map((date, idx) => (
              <option key={date} value={date}>
                {formatIstDate(date, dateLocale)}
                {idx === 0 ? ` (${t.todayCheckInPassed})` : ''}
              </option>
            ))}
          </select>
        </div>
      </div>

      {selectedGuestHouseId && selectedDate ? (
        <div className="mt-3 flex items-center justify-end border-t border-sandal-100 pt-3">
          <button
            type="button"
            onClick={() => void handleCopyLink()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-800 hover:bg-stone-50"
          >
            {linkCopied ? t.linkCopied : t.copyLink}
          </button>
        </div>
      ) : null}
    </section>
  );
}
