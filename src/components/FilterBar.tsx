import { useState } from 'react';
import type { GuestHouse } from '../api/types';
import { useI18n } from '../i18n/I18nContext';
import { formatIstDate } from '../utils/datetime';
import { AlertBanner } from './ui/AlertBanner';
import { Button } from './ui/Button';
import { CalendarIcon, LinkIcon } from './ui/Icons';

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

const SELECT_CLASS =
  'min-h-[44px] w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 shadow-sm transition-colors hover:border-stone-400 disabled:cursor-not-allowed disabled:bg-stone-100 disabled:text-stone-500';

/** Guest house and night selectors with loading, retry, and WhatsApp-friendly link copy. */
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
      <section aria-label={t.filterSectionLabel}>
        <AlertBanner
          message={guestHouseError}
          actionLabel={t.retry}
          onAction={onRetryGuestHouses}
        />
      </section>
    );
  }

  return (
    <section
      aria-label={t.filterSectionLabel}
      className="rounded-2xl border border-surface-200 bg-white p-4 shadow-sm sm:p-5"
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
            className={SELECT_CLASS}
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
            className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-stone-800"
          >
            <CalendarIcon className="h-4 w-4 text-brand-700" />
            <span>{t.nightLabel}</span>
          </label>
          <select
            id="night-date-select"
            value={selectedDate}
            disabled={nightDates.length === 0}
            onChange={(event) => onSelectDate(event.target.value)}
            className={SELECT_CLASS}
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
        <div className="mt-4 flex flex-col gap-2 border-t border-surface-100 pt-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-stone-600">{t.shareLinkHint}</p>
          <Button variant="secondary" size="sm" onClick={() => void handleCopyLink()}>
            <LinkIcon />
            <span>{linkCopied ? t.linkCopied : t.copyLink}</span>
          </Button>
        </div>
      ) : null}
    </section>
  );
}
