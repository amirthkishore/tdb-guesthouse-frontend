import { useRef, useState, type FormEvent } from 'react';
import { cancelBooking, getBookings, normalizePhone } from '../api/mockApi';
import { DEMO_DEVOTEE_PHONE } from '../api/seed';
import type { Booking } from '../api/types';
import { useI18n } from '../i18n/I18nContext';
import {
  formatIstDate,
  formatIstDateTime,
  formatIstTime,
  isCheckInPassed,
} from '../utils/datetime';

interface MyBookingsProps {
  onBookingCancelled: (booking: Booking) => void;
}

export function MyBookings({ onBookingCancelled }: MyBookingsProps) {
  const { t, dateLocale } = useI18n();
  const [phoneInput, setPhoneInput] = useState('');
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
  const lookupRequestIdRef = useRef(0);

  async function fetchBookingsForPhone(rawPhone: string) {
    const normalized = normalizePhone(rawPhone);
    if (normalized.length !== 10) {
      setPhoneError(t.errPhoneInvalid);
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
      if (requestId !== lookupRequestIdRef.current) {
        return;
      }
      setBookings(results);
    } catch (error) {
      if (requestId !== lookupRequestIdRef.current) {
        return;
      }
      setBookings([]);
      setLookupError(
        error instanceof Error ? error.message : 'Unable to load bookings.'
      );
    } finally {
      if (requestId === lookupRequestIdRef.current) {
        setLoading(false);
      }
    }
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void fetchBookingsForPhone(phoneInput);
  }

  async function handleConfirmCancel(booking: Booking) {
    if (pendingCancelRef.current.has(booking.id)) {
      return;
    }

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
      // Roll back to previous state so the user is never misled.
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
      <div className="rounded-xl border border-sandal-200 bg-white p-5 shadow-sm">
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
            <label
              htmlFor="lookup-phone"
              className="mb-1.5 block text-sm font-semibold text-stone-800"
            >
              {t.mobileNumberLabel}
            </label>
            <input
              id="lookup-phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              value={phoneInput}
              aria-invalid={Boolean(phoneError)}
              aria-describedby={phoneError ? 'lookup-phone-error' : 'lookup-phone-hint'}
              onChange={(event) => {
                setPhoneInput(event.target.value);
                setPhoneError(null);
              }}
              placeholder={t.phonePlaceholder}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900"
            />
            {phoneError ? (
              <p
                id="lookup-phone-error"
                role="alert"
                className="mt-1 text-xs font-medium text-maroon-800"
              >
                {phoneError}
              </p>
            ) : (
              <p id="lookup-phone-hint" className="mt-1 text-xs text-stone-600">
                {t.demoPhoneHint(DEMO_DEVOTEE_PHONE)}
              </p>
            )}
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center rounded-lg bg-maroon-700 px-5 py-2 text-sm font-semibold text-white hover:bg-maroon-800 disabled:cursor-not-allowed disabled:bg-stone-400"
          >
            {loading ? t.btnSearching : t.btnViewBookings}
          </button>
        </form>
      </div>

      {loading ? (
        <div
          aria-busy="true"
          className="rounded-xl border border-sandal-200 bg-white p-6 text-center text-sm font-medium text-stone-700 shadow-sm"
        >
          {t.loadingBookings}
        </div>
      ) : lookupError ? (
        <div role="alert" className="rounded-xl border border-maroon-200 bg-maroon-50 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm font-medium text-maroon-800">{lookupError}</p>
            {activePhone ? (
              <button
                type="button"
                onClick={() => void fetchBookingsForPhone(activePhone)}
                className="inline-flex shrink-0 items-center justify-center rounded-lg bg-maroon-700 px-4 py-2 text-sm font-medium text-white hover:bg-maroon-800"
              >
                {t.retry}
              </button>
            ) : null}
          </div>
        </div>
      ) : activePhone !== null && bookings.length === 0 ? (
        <div className="rounded-xl border border-dashed border-stone-300 bg-white p-6 text-center">
          <p className="text-sm font-semibold text-stone-800">
            {t.emptyBookingsTitle(activePhone)}
          </p>
          <p className="mt-1 text-xs text-stone-600">{t.emptyBookingsHint}</p>
        </div>
      ) : bookings.length > 0 ? (
        <ul className="space-y-3">
          {bookings.map((booking) => {
            const checkInClosed = isCheckInPassed(booking.checkInTime);
            const isCancelled = booking.status === 'cancelled';
            const isPendingCancel = pendingCancelIds.has(booking.id);
            const isConfirming = confirmingId === booking.id;
            const cancelError = cancelErrors[booking.id];

            return (
              <li
                key={booking.id}
                onKeyDown={(event) => {
                  if (event.key === 'Escape' && isConfirming) {
                    setConfirmingId(null);
                  }
                }}
                className="rounded-xl border border-sandal-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-stone-900">
                        {booking.guestHouseName}
                      </h3>
                      <span className="rounded bg-sandal-100 px-2 py-0.5 text-xs font-semibold text-stone-700">
                        {booking.id}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          isCancelled
                            ? 'bg-stone-200 text-stone-800'
                            : 'bg-emerald-100 text-emerald-900'
                        }`}
                      >
                        {isCancelled ? t.statusCancelled : t.statusConfirmed}
                      </span>
                      {isPendingCancel ? (
                        <span className="text-xs font-medium text-amber-900">
                          {t.updatingServer}
                        </span>
                      ) : null}
                    </div>

                    <dl className="grid gap-x-6 gap-y-1 text-sm text-stone-700 sm:grid-cols-2">
                      <div>
                        <dt className="inline font-medium text-stone-600">
                          {t.nightFieldLabel}:{' '}
                        </dt>
                        <dd className="inline font-semibold text-stone-900">
                          {formatIstDate(booking.date, dateLocale)}
                        </dd>
                      </div>
                      <div>
                        <dt className="inline font-medium text-stone-600">
                          {t.checkInLabel}:{' '}
                        </dt>
                        <dd className="inline font-semibold text-stone-900">
                          {formatIstTime(booking.checkInTime, dateLocale)}
                        </dd>
                      </div>
                      <div>
                        <dt className="inline font-medium text-stone-600">
                          {t.roomTypeFieldLabel}:{' '}
                        </dt>
                        <dd className="inline font-semibold text-stone-900">
                          {booking.roomType}
                        </dd>
                      </div>
                      <div>
                        <dt className="inline font-medium text-stone-600">
                          {t.roomsFieldLabel}:{' '}
                        </dt>
                        <dd className="inline font-semibold text-stone-900">
                          {booking.rooms}
                        </dd>
                      </div>
                    </dl>
                    <p className="text-xs text-stone-600">
                      {t.bookedOnLabel(
                        formatIstDateTime(booking.createdAt, dateLocale),
                        booking.devoteeName
                      )}
                    </p>
                  </div>

                  <div className="shrink-0 sm:text-right">
                    {isCancelled ? (
                      <p className="text-xs font-medium text-stone-600">
                        {t.bookingAlreadyCancelled}
                      </p>
                    ) : checkInClosed ? (
                      <p className="max-w-xs rounded-lg bg-stone-100 px-3 py-2 text-xs font-medium text-stone-700">
                        {t.cannotCancelPastCheckIn}
                      </p>
                    ) : isConfirming ? null : (
                      <button
                        type="button"
                        onClick={() => setConfirmingId(booking.id)}
                        className="inline-flex items-center justify-center rounded-lg border border-maroon-700 bg-white px-4 py-2 text-sm font-semibold text-maroon-800 hover:bg-maroon-50"
                      >
                        {t.btnCancelBooking}
                      </button>
                    )}
                  </div>
                </div>

                {isConfirming && !isCancelled && !checkInClosed ? (
                  <div className="mt-4 flex flex-col gap-3 rounded-lg border border-amber-300 bg-amber-50 p-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm font-medium text-stone-900">
                      {t.confirmCancelPrompt(booking.id, booking.rooms)}
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleConfirmCancel(booking)}
                        className="rounded-lg bg-maroon-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-maroon-800"
                      >
                        {t.btnConfirmCancel}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmingId(null)}
                        className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-800 hover:bg-stone-50"
                      >
                        {t.btnKeepBooking}
                      </button>
                    </div>
                  </div>
                ) : null}

                {cancelError ? (
                  <div
                    role="alert"
                    className="mt-3 rounded-lg border border-maroon-200 bg-maroon-50 px-3 py-2 text-xs font-medium text-maroon-800"
                  >
                    {cancelError}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
    </section>
  );
}
