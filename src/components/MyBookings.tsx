import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { cancelBooking, getBookings, normalizePhone } from '../api/mockApi';
import { DEMO_DEVOTEE_PHONE } from '../api/seed';
import type { Booking } from '../api/types';
import { useI18n } from '../i18n/I18nContext';
import { BookingCard } from './BookingCard';
import { AlertBanner } from './ui/AlertBanner';
import { Button } from './ui/Button';
import { FormField } from './ui/FormField';

interface MyBookingsProps {
  initialPhone?: string | null;
  onBookingCancelled: (booking: Booking) => void;
}

/**
 * Phone-based booking lookup with optimistic cancellation and rollback on error.
 * Individual booking presentation lives in `BookingCard`.
 */
export function MyBookings({ initialPhone, onBookingCancelled }: MyBookingsProps) {
  const { t } = useI18n();
  const [phoneInput, setPhoneInput] = useState(initialPhone ?? '');
  const [activePhone, setActivePhone] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);

  const [bookings, setBookings] = useState<Booking[]>([]);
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
    setActivePhone(normalized);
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

  useEffect(() => {
    if (initialPhone) {
      setPhoneInput(initialPhone);
      void fetchBookingsForPhone(initialPhone);
    }
  }, [initialPhone, fetchBookingsForPhone]);

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void fetchBookingsForPhone(phoneInput);
  }

  function handleUseDemoPhone() {
    setPhoneInput(DEMO_DEVOTEE_PHONE);
    void fetchBookingsForPhone(DEMO_DEVOTEE_PHONE);
  }

  async function handleConfirmCancel(booking: Booking) {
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
  }

  return (
    <section aria-labelledby="my-bookings-heading" className="space-y-5">
      <div className="rounded-2xl border border-sandal-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 id="my-bookings-heading" className="text-lg font-bold text-stone-900">
          {t.myBookingsHeading}
        </h2>
        <p className="mt-1 text-sm text-stone-600">{t.myBookingsHint}</p>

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
          <Button variant="secondary" size="sm" onClick={handleUseDemoPhone}>
            {t.btnUseDemoPhone}
          </Button>
        </form>
      </div>

      {loading ? (
        <div
          aria-busy="true"
          className="rounded-2xl border border-sandal-200 bg-white p-6 text-center text-sm font-medium text-stone-700 shadow-sm"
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
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center">
          <p className="text-sm font-semibold text-stone-800">
            {t.emptyBookingsTitle(activePhone)}
          </p>
          <p className="mt-1 text-xs text-stone-600">{t.emptyBookingsHint}</p>
        </div>
      ) : bookings.length > 0 ? (
        <ul className="space-y-3">
          {bookings.map((booking) => (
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
      ) : null}
    </section>
  );
}
