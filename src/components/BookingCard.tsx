import { memo } from 'react';
import type { Booking, GovernmentIdType } from '../api/types';
import { useI18n } from '../i18n/I18nContext';
import {
  formatIstDate,
  formatIstDateTime,
  formatIstTime,
  isCheckInPassed,
} from '../utils/datetime';
import { AlertBanner } from './ui/AlertBanner';
import { Button } from './ui/Button';
import { StatusBadge } from './ui/StatusBadge';

interface BookingCardProps {
  booking: Booking;
  isConfirming: boolean;
  isPendingCancel: boolean;
  cancelError?: string;
  onStartConfirm: (bookingId: string) => void;
  onCancelConfirm: () => void;
  onConfirmCancel: (booking: Booking) => void;
}

/** Displays one booking with inline cancellation confirmation and rollback error states. */
export const BookingCard = memo(function BookingCard({
  booking,
  isConfirming,
  isPendingCancel,
  cancelError,
  onStartConfirm,
  onCancelConfirm,
  onConfirmCancel,
}: BookingCardProps) {
  const { t, dateLocale } = useI18n();

  const checkInClosed = isCheckInPassed(booking.checkInTime);
  const isCancelled = booking.status === 'cancelled';

  const idTypeLabels: Record<GovernmentIdType, string> = {
    aadhaar: t.govIdOptionAadhaar,
    voter_id: t.govIdOptionVoterId,
    passport: t.govIdOptionPassport,
    driving_licence: t.govIdOptionDrivingLicence,
  };

  return (
    <li
      onKeyDown={(event) => {
        if (event.key === 'Escape' && isConfirming) {
          onCancelConfirm();
        }
      }}
      className="rounded-2xl border border-surface-200 bg-white p-5 shadow-sm"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-bold text-stone-900">
              {booking.guestHouseName}
            </h3>
            <span className="rounded bg-surface-100 px-2 py-0.5 text-xs font-semibold tabular-nums text-slate-700">
              {booking.id}
            </span>
            <StatusBadge tone={isCancelled ? 'neutral' : 'success'}>
              {isCancelled ? t.statusCancelled : t.statusConfirmed}
            </StatusBadge>
            {isPendingCancel ? (
              <span className="text-xs font-medium text-amber-900">
                {t.updatingServer}
              </span>
            ) : null}
          </div>

          <dl className="grid gap-x-6 gap-y-1.5 text-sm text-stone-700 sm:grid-cols-2">
            <div>
              <dt className="inline font-medium text-stone-600">{t.nightFieldLabel}: </dt>
              <dd className="inline font-semibold text-stone-900">
                {formatIstDate(booking.date, dateLocale)}
              </dd>
            </div>
            <div>
              <dt className="inline font-medium text-stone-600">{t.checkInLabel}: </dt>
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
              <dt className="inline font-medium text-stone-600">{t.roomsFieldLabel}: </dt>
              <dd className="inline font-semibold tabular-nums text-stone-900">
                {booking.rooms}
              </dd>
            </div>
            {booking.governmentIdType && booking.governmentIdMasked ? (
              <div>
                <dt className="inline font-medium text-slate-600">
                  {t.idProofFieldLabel}:{' '}
                </dt>
                <dd className="inline font-semibold tabular-nums text-slate-900">
                  {idTypeLabels[booking.governmentIdType]} ({booking.governmentIdMasked})
                </dd>
              </div>
            ) : null}
            {booking.email ? (
              <div>
                <dt className="inline font-medium text-slate-600">
                  {t.emailFieldLabel}:{' '}
                </dt>
                <dd className="inline font-semibold text-slate-900">
                  {booking.email}
                </dd>
              </div>
            ) : null}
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
            <p className="max-w-xs rounded-xl bg-stone-100 px-3 py-2 text-xs font-medium text-stone-700">
              {t.cannotCancelPastCheckIn}
            </p>
          ) : isConfirming ? null : (
            <Button variant="dangerOutline" onClick={() => onStartConfirm(booking.id)}>
              {t.btnCancelBooking}
            </Button>
          )}
        </div>
      </div>

      {isConfirming && !isCancelled && !checkInClosed ? (
        <div className="mt-4 flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3.5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm font-medium text-stone-900">
            {t.confirmCancelPrompt(booking.id, booking.rooms)}
          </p>
          <div className="flex items-center gap-2">
            <Button size="sm" onClick={() => onConfirmCancel(booking)}>
              {t.btnConfirmCancel}
            </Button>
            <Button size="sm" variant="secondary" onClick={onCancelConfirm}>
              {t.btnKeepBooking}
            </Button>
          </div>
        </div>
      ) : null}

      {cancelError ? (
        <div className="mt-3">
          <AlertBanner compact message={cancelError} />
        </div>
      ) : null}
    </li>
  );
});
