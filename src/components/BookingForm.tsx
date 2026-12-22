import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createBooking } from '../api/mockApi';
import type { Booking, GuestHouse, RoomTypeAvailability } from '../api/types';
import { useI18n } from '../i18n/I18nContext';
import { formatIstDate, formatIstTime, isCheckInPassed } from '../utils/datetime';
import {
  validateBookingForm,
  type BookingFieldErrors,
} from '../utils/validation';
import { AlertBanner } from './ui/AlertBanner';
import { Button } from './ui/Button';
import { FormField } from './ui/FormField';

interface BookingFormProps {
  guestHouse: GuestHouse;
  room: RoomTypeAvailability;
  onBookingSuccess: (booking: Booking) => void;
  onBookingError?: (message: string) => void;
}

function generateIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function getValidRoomCount(raw: string): number | null {
  if (raw.trim() === '') return null;
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed >= 1 ? parsed : null;
}

/**
 * Validated booking form with synchronous double-submit protection
 * and client-side idempotency key reuse across failed retries.
 */
export function BookingForm({
  guestHouse,
  room,
  onBookingSuccess,
  onBookingError,
}: BookingFormProps) {
  const { t, dateLocale } = useI18n();
  const [devoteeName, setDevoteeName] = useState('');
  const [phone, setPhone] = useState('');
  const [roomsInput, setRoomsInput] = useState('1');
  const [fieldErrors, setFieldErrors] = useState<BookingFieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const sectionRef = useRef<HTMLElement | null>(null);
  // Synchronous ref mutex blocks rapid double-clicks before React disables the button.
  const isSubmittingRef = useRef(false);
  // Same key is reused on retries so a dropped response never creates a duplicate booking.
  const idempotencyKeyRef = useRef<string>(generateIdempotencyKey());

  const checkInClosed = isCheckInPassed(room.checkInTime);
  const cannotBook = checkInClosed || room.remainingRooms <= 0;
  const validEstimateCount = getValidRoomCount(roomsInput);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof el.scrollIntoView !== 'function') return;
    const prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'nearest',
    });
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmittingRef.current) return;
    setSubmitError(null);

    if (cannotBook) {
      const msg = checkInClosed ? t.cannotBookCheckInPassed : t.cannotBookSoldOut;
      setSubmitError(msg);
      onBookingError?.(msg);
      return;
    }

    const errors = validateBookingForm(
      { devoteeName, phone, rooms: roomsInput },
      room.remainingRooms,
      {
        nameRequired: t.errNameRequired,
        phoneInvalid: t.errPhoneInvalid,
        roomsWholeNumber: t.errRoomsWholeNumber,
        roomsExceeds: t.errRoomsExceeds,
      }
    );
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    isSubmittingRef.current = true;
    setSubmitting(true);
    try {
      const booking = await createBooking({
        guestHouseId: guestHouse.id,
        date: room.date,
        roomTypeId: room.id,
        devoteeName: devoteeName.trim(),
        phone,
        rooms: Number(roomsInput),
        idempotencyKey: idempotencyKeyRef.current,
      });
      idempotencyKeyRef.current = generateIdempotencyKey();
      setDevoteeName('');
      setPhone('');
      setRoomsInput('1');
      setFieldErrors({});
      onBookingSuccess(booking);
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : 'Unable to complete booking.';
      setSubmitError(msg);
      onBookingError?.(msg);
    } finally {
      isSubmittingRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <section
      ref={sectionRef}
      aria-labelledby="booking-form-heading"
      className="rounded-2xl border border-sandal-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <h2 id="booking-form-heading" className="text-lg font-bold text-stone-900">
        {t.bookingFormHeading}
      </h2>

      <div className="mt-3 rounded-xl border border-sandal-200 bg-sandal-50 px-4 py-3 text-sm text-stone-800">
        <p className="font-semibold text-stone-900">
          {guestHouse.name} — {room.roomType}
        </p>
        <p className="mt-0.5 tabular-nums text-stone-700">
          {formatIstDate(room.date, dateLocale)} · {t.checkInLabel}{' '}
          {formatIstTime(room.checkInTime, dateLocale)} ·{' '}
          <strong>{t.remainingCount(room.remainingRooms)}</strong>
        </p>
      </div>

      {cannotBook ? (
        <div className="mt-4">
          <AlertBanner
            message={checkInClosed ? t.cannotBookCheckInPassed : t.cannotBookSoldOut}
          />
        </div>
      ) : (
        <form
          onSubmit={(event) => void handleSubmit(event)}
          noValidate
          className="mt-5 space-y-5"
        >
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField
              id="devotee-name"
              label={t.devoteeNameLabel}
              type="text"
              autoComplete="name"
              value={devoteeName}
              error={fieldErrors.devoteeName}
              placeholder={t.devoteeNamePlaceholder}
              onChange={(event) => {
                setDevoteeName(event.target.value);
                setFieldErrors((prev) => ({ ...prev, devoteeName: undefined }));
              }}
            />

            <FormField
              id="devotee-phone"
              label={t.phoneLabel}
              type="tel"
              autoComplete="tel"
              inputMode="numeric"
              value={phone}
              error={fieldErrors.phone}
              placeholder={t.phonePlaceholder}
              onChange={(event) => {
                setPhone(event.target.value);
                setFieldErrors((prev) => ({ ...prev, phone: undefined }));
              }}
            />

            <FormField
              id="rooms-count"
              label={t.roomsCountLabel}
              type="number"
              min={1}
              max={room.remainingRooms}
              step={1}
              value={roomsInput}
              error={fieldErrors.rooms}
              onChange={(event) => {
                setRoomsInput(event.target.value);
                setFieldErrors((prev) => ({ ...prev, rooms: undefined }));
              }}
            />
          </div>

          {submitError ? (
            <div className="space-y-1.5">
              <AlertBanner message={submitError} />
              <p className="text-xs text-stone-700">{t.safeRetryNote}</p>
            </div>
          ) : null}

          <div className="flex flex-col gap-3 border-t border-sandal-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm tabular-nums text-stone-700">
              {t.estimatedTotal}:{' '}
              <strong className="text-base font-bold text-stone-900">
                {validEstimateCount !== null
                  ? `₹${(validEstimateCount * room.pricePerNightInr).toLocaleString(dateLocale)}`
                  : '—'}
              </strong>
            </p>
            <Button type="submit" disabled={submitting} aria-busy={submitting}>
              {submitting
                ? t.btnBooking
                : submitError
                  ? t.btnRetryBooking
                  : t.btnBookRooms}
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
