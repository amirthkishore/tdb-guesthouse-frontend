import { useRef, useState, type FormEvent } from 'react';
import { createBooking } from '../api/mockApi';
import type {
  Booking,
  GovernmentIdType,
  GuestHouse,
  RoomTypeAvailability,
} from '../api/types';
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
  onSubmittingChange?: (submitting: boolean) => void;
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

const SELECT_CLASS =
  'min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm transition-colors hover:border-slate-400';

/**
 * Validated booking form rendered inside the booking popup modal.
 * Collects devotee contact, required government ID, and optional email.
 * Guards against rapid double-submits via a synchronous ref mutex and reuses
 * the same idempotency key across retries after failures.
 */
export function BookingForm({
  guestHouse,
  room,
  onBookingSuccess,
  onBookingError,
  onSubmittingChange,
}: BookingFormProps) {
  const { t, dateLocale } = useI18n();
  const [devoteeName, setDevoteeName] = useState('');
  const [phone, setPhone] = useState('');
  const [roomsInput, setRoomsInput] = useState('1');
  const [governmentIdType, setGovernmentIdType] =
    useState<GovernmentIdType>('aadhaar');
  const [governmentIdNumber, setGovernmentIdNumber] = useState('');
  const [email, setEmail] = useState('');
  const [fieldErrors, setFieldErrors] = useState<BookingFieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Synchronous ref mutex blocks rapid double-clicks before React disables the button.
  const isSubmittingRef = useRef(false);
  // Same key is reused on retries so a dropped response never creates a duplicate booking.
  const idempotencyKeyRef = useRef<string>(generateIdempotencyKey());

  const checkInClosed = isCheckInPassed(room.checkInTime);
  const cannotBook = checkInClosed || room.remainingRooms <= 0;
  const validEstimateCount = getValidRoomCount(roomsInput);

  function setBusy(busy: boolean) {
    isSubmittingRef.current = busy;
    setSubmitting(busy);
    onSubmittingChange?.(busy);
  }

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
      {
        devoteeName,
        phone,
        rooms: roomsInput,
        governmentIdType,
        governmentIdNumber,
        email,
      },
      room.remainingRooms,
      {
        nameRequired: t.errNameRequired,
        phoneInvalid: t.errPhoneInvalid,
        roomsWholeNumber: t.errRoomsWholeNumber,
        roomsExceeds: t.errRoomsExceeds,
        govIdRequired: t.errGovIdRequired,
        govIdInvalidAadhaar: t.errGovIdInvalidAadhaar,
        govIdInvalidGeneral: t.errGovIdInvalidGeneral,
        emailInvalid: t.errEmailInvalid,
      }
    );
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setBusy(true);
    try {
      const booking = await createBooking({
        guestHouseId: guestHouse.id,
        date: room.date,
        roomTypeId: room.id,
        devoteeName: devoteeName.trim(),
        phone,
        rooms: Number(roomsInput),
        governmentIdType,
        governmentIdNumber,
        email: email.trim() || undefined,
        idempotencyKey: idempotencyKeyRef.current,
      });
      idempotencyKeyRef.current = generateIdempotencyKey();
      setDevoteeName('');
      setPhone('');
      setRoomsInput('1');
      setGovernmentIdType('aadhaar');
      setGovernmentIdNumber('');
      setEmail('');
      setFieldErrors({});
      onBookingSuccess(booking);
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : 'Unable to complete booking.';
      setSubmitError(msg);
      onBookingError?.(msg);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-surface-200 bg-brand-50/70 px-4 py-3 text-sm text-slate-800">
        <p className="font-semibold text-slate-900">
          {guestHouse.name} — {room.roomType}
        </p>
        <p className="mt-0.5 tabular-nums text-slate-700">
          {formatIstDate(room.date, dateLocale)} · {t.checkInLabel}{' '}
          {formatIstTime(room.checkInTime, dateLocale)} ·{' '}
          <strong>{t.remainingCount(room.remainingRooms)}</strong>
        </p>
      </div>

      {cannotBook ? (
        <AlertBanner
          message={checkInClosed ? t.cannotBookCheckInPassed : t.cannotBookSoldOut}
        />
      ) : (
        <form
          onSubmit={(event) => void handleSubmit(event)}
          noValidate
          className="space-y-5"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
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
            </div>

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

            <div>
              <label
                htmlFor="gov-id-type"
                className="mb-1.5 block text-sm font-semibold text-slate-800"
              >
                {t.govIdTypeLabel}
              </label>
              <select
                id="gov-id-type"
                value={governmentIdType}
                onChange={(event) => {
                  setGovernmentIdType(event.target.value as GovernmentIdType);
                  setFieldErrors((prev) => ({
                    ...prev,
                    governmentIdNumber: undefined,
                  }));
                }}
                className={SELECT_CLASS}
              >
                <option value="aadhaar">{t.govIdOptionAadhaar}</option>
                <option value="voter_id">{t.govIdOptionVoterId}</option>
                <option value="passport">{t.govIdOptionPassport}</option>
                <option value="driving_licence">
                  {t.govIdOptionDrivingLicence}
                </option>
              </select>
            </div>

            <FormField
              id="gov-id-number"
              label={t.govIdNumberLabel}
              type="text"
              inputMode={governmentIdType === 'aadhaar' ? 'numeric' : 'text'}
              value={governmentIdNumber}
              error={fieldErrors.governmentIdNumber}
              hint={t.govIdPrivacyHint}
              placeholder={
                governmentIdType === 'aadhaar'
                  ? t.govIdPlaceholderAadhaar
                  : t.govIdPlaceholderGeneral
              }
              onChange={(event) => {
                setGovernmentIdNumber(event.target.value);
                setFieldErrors((prev) => ({
                  ...prev,
                  governmentIdNumber: undefined,
                }));
              }}
            />

            <div className="sm:col-span-2">
              <FormField
                id="devotee-email"
                label={t.emailLabel}
                type="email"
                autoComplete="email"
                value={email}
                error={fieldErrors.email}
                hint={t.emailHint}
                placeholder={t.emailPlaceholder}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setFieldErrors((prev) => ({ ...prev, email: undefined }));
                }}
              />
            </div>
          </div>

          {submitError ? (
            <div className="space-y-1.5">
              <AlertBanner message={submitError} />
              <p className="text-xs text-slate-700">{t.safeRetryNote}</p>
            </div>
          ) : null}

          <div className="flex flex-col gap-3 border-t border-surface-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm tabular-nums text-slate-700">
              {t.estimatedTotal}:{' '}
              <strong className="text-base font-bold text-slate-900">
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
    </div>
  );
}
