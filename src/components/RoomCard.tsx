import { memo } from 'react';
import type { RoomTypeAvailability } from '../api/types';
import { useI18n } from '../i18n/I18nContext';
import { formatIstTime, isCheckInPassed } from '../utils/datetime';
import { Button } from './ui/Button';
import { ClockIcon } from './ui/Icons';
import { StatusBadge } from './ui/StatusBadge';

interface RoomCardProps {
  room: RoomTypeAvailability;
  isSelected: boolean;
  onSelect: (room: RoomTypeAvailability) => void;
  onIntent?: () => void;
}

/** Displays a single room type with clear status, availability bar, and action button. */
export const RoomCard = memo(function RoomCard({
  room,
  isSelected,
  onSelect,
  onIntent,
}: RoomCardProps) {
  const { t, dateLocale } = useI18n();

  const checkInClosed = isCheckInPassed(room.checkInTime);
  const soldOut = room.remainingRooms <= 0;
  const disabled = checkInClosed || soldOut;
  const isLowAvailability = !disabled && room.remainingRooms <= 2;
  const fillPercent =
    room.totalRooms > 0
      ? Math.round((room.remainingRooms / room.totalRooms) * 100)
      : 0;

  return (
    <li
      className={`rounded-2xl border p-4 shadow-sm transition-colors sm:p-5 ${
        isSelected && !disabled
          ? 'border-brand-700 bg-brand-50/50 ring-1 ring-brand-700'
          : disabled
            ? 'border-surface-200 bg-slate-50/80'
            : 'border-surface-200 bg-white hover:border-brand-200'
      }`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex-1 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-bold text-stone-900">{room.roomType}</h3>
            {checkInClosed ? (
              <StatusBadge tone="neutral">{t.statusCheckInPassed}</StatusBadge>
            ) : soldOut ? (
              <StatusBadge tone="danger">{t.statusFullyBooked}</StatusBadge>
            ) : isLowAvailability ? (
              <StatusBadge tone="warning">
                {t.lowAvailabilityHint(room.remainingRooms)}
              </StatusBadge>
            ) : (
              <StatusBadge tone="success">{t.statusAvailable}</StatusBadge>
            )}
          </div>

          <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-stone-700">
            <span className="inline-flex items-center gap-1.5">
              <ClockIcon className="h-4 w-4 text-stone-500" />
              {t.checkInLabel}:{' '}
              <strong className="font-semibold text-stone-900">
                {formatIstTime(room.checkInTime, dateLocale)}
              </strong>
            </span>
            <span className="tabular-nums">
              {t.remainingLabel}:{' '}
              <strong className="font-semibold text-stone-900">
                {t.remainingOfTotal(room.remainingRooms, room.totalRooms)}
              </strong>
            </span>
            <span className="tabular-nums">
              {t.tariffLabel}:{' '}
              <strong className="font-semibold text-stone-900">
                ₹{room.pricePerNightInr.toLocaleString(dateLocale)} / {t.perNight}
              </strong>
            </span>
          </div>

          <div
            aria-hidden="true"
            className="h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-surface-200"
          >
            <div
              className={`h-full rounded-full transition-all ${
                disabled
                  ? 'bg-stone-400'
                  : isLowAvailability
                    ? 'bg-amber-600'
                    : 'bg-emerald-700'
              }`}
              style={{ width: `${fillPercent}%` }}
            />
          </div>

          {checkInClosed ? (
            <p className="text-xs text-stone-600">{t.reasonCheckInPassed}</p>
          ) : soldOut ? (
            <p className="text-xs font-medium text-red-800">{t.reasonFullyBooked}</p>
          ) : null}
        </div>

        <Button
          disabled={disabled}
          aria-pressed={isSelected && !disabled}
          onMouseEnter={disabled ? undefined : onIntent}
          onFocus={disabled ? undefined : onIntent}
          onClick={() => onSelect(room)}
          className={isSelected && !disabled ? 'bg-brand-800' : ''}
        >
          {disabled
            ? checkInClosed
              ? t.btnCheckInPassed
              : t.btnFullyBooked
            : isSelected
              ? t.btnSelected
              : t.btnSelectRoom}
        </Button>
      </div>
    </li>
  );
});
