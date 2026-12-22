import { useRef, useState, type FormEvent } from 'react';
import { createBooking } from '../api/mockApi';
import type { Booking, GuestHouse, RoomTypeAvailability } from '../api/types';
import { useI18n } from '../i18n/I18nContext';
import { formatIstDate, formatIstTime, isCheckInPassed } from '../utils/datetime';
import {
  validateBookingForm,
  type BookingFieldErrors,
} from '../utils/validation';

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

  // Synchronous ref mutex blocks rapid double-clicks before React disables the button.
  const isSubmittingRef = useRef(false);
  // Reuse the same key across retries so a dropped response never creates a duplicate booking.
  const idempotencyKeyRef = useRef<string>(generateIdempotencyKey());

  const checkInClosed = isCheckInPassed(room.checkInTime);
  const cannotBook = checkInClosed || room.remainingRooms <= 0;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmittingRef.current) {
      return;
    }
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
    if (Object.keys(errors).length > 0) {
      return;
    }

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

  const parsedRooms = Number(roomsInput);
  const validEstimateCount =
    roomsInput.trim() !== '' &&
    Number.isInteger(parsedRooms) &&
    parsedRooms >= 1
      ? parsedRooms
      : null;

  return (
    <section
      aria-labelledby="booking-form-heading"
      className="rounded-xl border border-sandal-200 bg-white p-5 shadow-sm"
    >
      <h2 id="booking-form-heading" className="text-lg font-bold text-stone-900">
        {t.bookingFormHeading}
      </h2>

      <div className="mt-3 rounded-lg bg-sandal-100 px-4 py-3 text-sm text-stone-800">
        <p className="font-semibold text-stone-900">
          {guestHouse.name} — {room.roomType}
        </p>
        <p className="mt-0.5 text-stone-700">
          {formatIstDate(room.date, dateLocale)} · {t.checkInLabel}{' '}
          {formatIstTime(room.checkInTime, dateLocale)} ·{' '}
          <strong>{t.remainingCount(room.remainingRooms)}</strong>
        </p>
      </div>

      {cannotBook ? (
        <p className="mt-4 rounded-lg border border-maroon-200 bg-maroon-50 px-4 py-3 text-sm font-medium text-maroon-800">
          {checkInClosed ? t.cannotBookCheckInPassed : t.cannotBookSoldOut}
        </p>
      ) : (
        <form onSubmit={(event) => void handleSubmit(event)} noValidate className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="devotee-name"
                className="mb-1.5 block text-sm font-semibold text-stone-800"
              >
                {t.devoteeNameLabel}
              </label>
              <input
                id="devotee-name"
                type="text"
                autoComplete="name"
                value={devoteeName}
                aria-invalid={Boolean(fieldErrors.devoteeName)}
                aria-describedby={fieldErrors.devoteeName ? 'devotee-name-error' : undefined}
                onChange={(event) => {
                  setDevoteeName(event.target.value);
                  setFieldErrors((prev) => ({ ...prev, devoteeName: undefined }));
                }}
                placeholder={t.devoteeNamePlaceholder}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900"
              />
              {fieldErrors.devoteeName ? (
                <p
                  id="devotee-name-error"
                  role="alert"
                  className="mt-1 text-xs font-medium text-maroon-800"
                >
                  {fieldErrors.devoteeName}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="devotee-phone"
                className="mb-1.5 block text-sm font-semibold text-stone-800"
              >
                {t.phoneLabel}
              </label>
              <input
                id="devotee-phone"
                type="tel"
                autoComplete="tel"
                inputMode="numeric"
                value={phone}
                aria-invalid={Boolean(fieldErrors.phone)}
                aria-describedby={fieldErrors.phone ? 'devotee-phone-error' : undefined}
                onChange={(event) => {
                  setPhone(event.target.value);
                  setFieldErrors((prev) => ({ ...prev, phone: undefined }));
                }}
                placeholder={t.phonePlaceholder}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900"
              />
              {fieldErrors.phone ? (
                <p
                  id="devotee-phone-error"
                  role="alert"
                  className="mt-1 text-xs font-medium text-maroon-800"
                >
                  {fieldErrors.phone}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="rooms-count"
                className="mb-1.5 block text-sm font-semibold text-stone-800"
              >
                {t.roomsCountLabel}
              </label>
              <input
                id="rooms-count"
                type="number"
                min={1}
                max={room.remainingRooms}
                step={1}
                value={roomsInput}
                aria-invalid={Boolean(fieldErrors.rooms)}
                aria-describedby={fieldErrors.rooms ? 'rooms-count-error' : undefined}
                onChange={(event) => {
                  setRoomsInput(event.target.value);
                  setFieldErrors((prev) => ({ ...prev, rooms: undefined }));
                }}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900"
              />
              {fieldErrors.rooms ? (
                <p
                  id="rooms-count-error"
                  role="alert"
                  className="mt-1 text-xs font-medium text-maroon-800"
                >
                  {fieldErrors.rooms}
                </p>
              ) : null}
            </div>
          </div>

          {submitError ? (
            <div
              role="alert"
              className="rounded-lg border border-maroon-200 bg-maroon-50 px-4 py-3 text-sm font-medium text-maroon-800"
            >
              {submitError}
            </div>
          ) : null}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-stone-600">
              {t.estimatedTotal}:{' '}
              <strong className="text-stone-900">
                {validEstimateCount !== null
                  ? `₹${(validEstimateCount * room.pricePerNightInr).toLocaleString(dateLocale)}`
                  : '—'}
              </strong>
            </p>
            <button
              type="submit"
              disabled={submitting}
              aria-busy={submitting}
              className="inline-flex items-center justify-center rounded-lg bg-maroon-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-maroon-800 disabled:cursor-not-allowed disabled:bg-stone-400"
            >
              {submitting
                ? t.btnBooking
                : submitError
                  ? t.btnRetryBooking
                  : t.btnBookRooms}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
