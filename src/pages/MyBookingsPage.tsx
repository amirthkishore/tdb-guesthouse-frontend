import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { cancelBooking, getBookings, normalizePhone } from '../api/mockApi';
import { DEMO_DEVOTEE_PHONE } from '../api/seed';
import type { Booking } from '../api/types';
import { BookingCard } from '../components/BookingCard';
import { AlertBanner } from '../components/ui/AlertBanner';
import { Button } from '../components/ui/Button';
import { FormField } from '../components/ui/FormField';
import { useI18n } from '../i18n/I18nContext';

type StatusFilter = 'all' | 'confirmed' | 'cancelled';

const LAST_PHONE_STORAGE_KEY = 'tdb-last-booking-phone';

function readLastPhone(): string | null {
  try {
    const saved = window.sessionStorage.getItem(LAST_PHONE_STORAGE_KEY);
    return saved && saved.length === 10 ? saved : null;
  } catch {
    return null;
  }
}

function saveLastPhone(phone: string) {
  try {
    window.sessionStorage.setItem(LAST_PHONE_STORAGE_KEY, phone);
  } catch {
    // Ignore storage quota or private browsing errors.
  }
}

interface MyBookingsPageProps {
  onBookingCancelled: (booking: Booking) => void;
}

/**
 * Route page for `/my-bookings`.
 * Syncs searched phone with `?phone=` for refresh/shareability, offers quick
 * demo/last-phone shortcuts, status filter pills, and optimistic cancellation.
 */
export default function MyBookingsPage({ onBookingCancelled }: MyBookingsPageProps) {
  const { t } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlPhone = searchParams.get('phone') ?? '';

  const [phoneInput, setPhoneInput] = useState(urlPhone);
  const [activePhone, setActivePhone] = useState<string | null>(null);
  const [lastPhone, setLastPhone] = useState<string | null>(readLastPhone);
  const [phoneError, setPhoneError] = useState<string | null>(null);

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [loading, setLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [pendingCancelIds, setPendingCancelIds] = useState<Set<string>>(
    () => new Set()
  );
  const [cancelErrors, setCancelErrors] = useState<Record<string, string>>({});

  const pendingCancelRef = useRef<Set<string>>(new Set());
  // Prevents stale responses from an earlier phone search overwriting newer results.
  const lookupRequestIdRef = useRef(0);
  const phoneInvalidMessageRef = useRef(t.errPhoneInvalid);
  phoneInvalidMessageRef.current = t.errPhoneInvalid;

  const fetchBookingsForPhone = useCallback(async (rawPhone: string) => {
    const normalized = normalizePhone(rawPhone);
    if (normalized.length !== 10) {
      setPhoneError(phoneInvalidMessageRef.current);
      return;
    }

    const requestId = ++lookupRequestIdRef.current;
    setPhoneError(null);
    setLookupError(null);
    setConfirmingId(null);
    setCancelErrors({});
    setStatusFilter('all');
    setActivePhone(normalized);
    setLastPhone(normalized);
    saveLastPhone(normalized);
    setLoading(true);

    try {
      const results = await getBookings(normalized);
      if (requestId !== lookupRequestIdRef.current) return;
      setBookings(results);
    } catch (error) {
      if (requestId !== lookupRequestIdRef.current) return;
      setBookings([]);
      setLookupError(
        error instanceof Error ? error.message : 'Unable to load bookings.'
      );
    } finally {
      if (requestId === lookupRequestIdRef.current) {
        setLoading(false);
      }
    }
  }, []);

  // Auto-load bookings when visiting `/my-bookings?phone=...` directly.
  useEffect(() => {
    if (!urlPhone) return;
    const normalized = normalizePhone(urlPhone);
    if (normalized.length === 10 && normalized !== activePhone) {
      setPhoneInput(normalized);
      void fetchBookingsForPhone(normalized);
    }
  }, [urlPhone, activePhone, fetchBookingsForPhone]);

  function submitPhone(rawPhone: string) {
    const normalized = normalizePhone(rawPhone);
    if (normalized.length !== 10) {
      setPhoneError(phoneInvalidMessageRef.current);
      return;
    }
    setPhoneInput(normalized);
    if (urlPhone !== normalized) {
      setSearchParams({ phone: normalized }, { replace: false });
    }
    void fetchBookingsForPhone(normalized);
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submitPhone(phoneInput);
  }

  const handleConfirmCancel = useCallback(
    async (booking: Booking) => {
      if (pendingCancelRef.current.has(booking.id)) return;

      const previousStatus = booking.status;
      setConfirmingId(null);
      setCancelErrors((prev) => {
        const next = { ...prev };
        delete next[booking.id];
        return next;
      });

      pendingCancelRef.current.add(booking.id);
      setPendingCancelIds(new Set(pendingCancelRef.current));

      // Optimistic update: reflect cancellation immediately without waiting for network.
      setBookings((current) =>
        current.map((entry) =>
          entry.id === booking.id ? { ...entry, status: 'cancelled' } : entry
        )
      );

      try {
        const updated = await cancelBooking(booking.id);
        setBookings((current) =>
          current.map((entry) => (entry.id === booking.id ? updated : entry))
        );
        onBookingCancelled(updated);
      } catch (error) {
        // Roll back so the user is never left believing a failed cancellation succeeded.
        setBookings((current) =>
          current.map((entry) =>
            entry.id === booking.id ? { ...entry, status: previousStatus } : entry
          )
        );
        setCancelErrors((prev) => ({
          ...prev,
          [booking.id]: t.cancelFailureMessage(
            error instanceof Error ? error.message : 'Network error.'
          ),
        }));
      } finally {
        pendingCancelRef.current.delete(booking.id);
        setPendingCancelIds(new Set(pendingCancelRef.current));
      }
    },
    [onBookingCancelled, t]
  );

  const counts = useMemo(() => {
    const confirmed = bookings.filter((b) => b.status === 'confirmed').length;
    const cancelled = bookings.filter((b) => b.status === 'cancelled').length;
    return { all: bookings.length, confirmed, cancelled };
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    if (statusFilter === 'all') return bookings;
    return bookings.filter((b) => b.status === statusFilter);
  }, [bookings, statusFilter]);

  const showLastPhoneShortcut =
    lastPhone !== null && lastPhone !== DEMO_DEVOTEE_PHONE && lastPhone !== activePhone;

  return (
    <section aria-labelledby="my-bookings-heading" className="space-y-5">
      <div className="rounded-2xl border border-surface-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 id="my-bookings-heading" className="text-lg font-bold text-stone-900">
              {t.myBookingsHeading}
            </h2>
            <p className="mt-1 text-sm text-stone-600">{t.myBookingsHint}</p>
          </div>
          <Link
            to="/"
            className="inline-flex min-h-[36px] shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-surface-100"
          >
            {t.btnBookAnotherRoom}
          </Link>
        </div>

        <form
          onSubmit={handleSearch}
          noValidate
          className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end"
        >
          <div className="flex-1 sm:max-w-xs">
            <FormField
              id="lookup-phone"
              label={t.mobileNumberLabel}
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              value={phoneInput}
              error={phoneError ?? undefined}
              hint={t.demoPhoneHint(DEMO_DEVOTEE_PHONE)}
              placeholder={t.phonePlaceholder}
              onChange={(event) => {
                setPhoneInput(event.target.value);
                setPhoneError(null);
              }}
            />
          </div>
          <Button type="submit" disabled={loading}>
            {loading ? t.btnSearching : t.btnViewBookings}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => submitPhone(DEMO_DEVOTEE_PHONE)}
          >
            {t.btnUseDemoPhone}
          </Button>
          {showLastPhoneShortcut ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => submitPhone(lastPhone)}
            >
              {t.btnUseLastPhone(lastPhone)}
            </Button>
          ) : null}
        </form>
      </div>

      {loading ? (
        <div
          aria-busy="true"
          className="rounded-2xl border border-surface-200 bg-white p-6 text-center text-sm font-medium text-slate-700 shadow-sm"
        >
          {t.loadingBookings}
        </div>
      ) : lookupError ? (
        <AlertBanner
          message={lookupError}
          actionLabel={activePhone ? t.retry : undefined}
          onAction={
            activePhone ? () => void fetchBookingsForPhone(activePhone) : undefined
          }
        />
      ) : activePhone !== null && bookings.length === 0 ? (
        <div className="space-y-3 rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center">
          <div>
            <p className="text-sm font-semibold text-stone-800">
              {t.emptyBookingsTitle(activePhone)}
            </p>
            <p className="mt-1 text-xs text-stone-600">{t.emptyBookingsHint}</p>
          </div>
          <Link
            to="/"
            className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-brand-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-800"
          >
            {t.btnBookAnotherRoom}
          </Link>
        </div>
      ) : bookings.length > 0 ? (
        <div className="space-y-3">
          <div
            role="group"
            aria-label={t.bookingFilterLabel}
            className="flex flex-wrap gap-2"
          >
            {(
              [
                ['all', t.filterAll(counts.all)],
                ['confirmed', t.filterConfirmed(counts.confirmed)],
                ['cancelled', t.filterCancelled(counts.cancelled)],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={statusFilter === value}
                onClick={() => setStatusFilter(value)}
                className={`min-h-[36px] rounded-full px-3.5 py-1 text-xs font-semibold transition-colors ${
                  statusFilter === value
                    ? 'bg-brand-700 text-white shadow-sm'
                    : 'border border-surface-200 bg-white text-slate-800 hover:bg-surface-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {filteredBookings.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-6 text-center text-sm text-stone-700">
              {t.noFilteredBookings}
            </div>
          ) : (
            <ul className="space-y-3">
              {filteredBookings.map((booking) => (
                <BookingCard
                  key={booking.id}
                  booking={booking}
                  isConfirming={confirmingId === booking.id}
                  isPendingCancel={pendingCancelIds.has(booking.id)}
                  cancelError={cancelErrors[booking.id]}
                  onStartConfirm={setConfirmingId}
                  onCancelConfirm={() => setConfirmingId(null)}
                  onConfirmCancel={(target) => void handleConfirmCancel(target)}
                />
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </section>
  );
}
