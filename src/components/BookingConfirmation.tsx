import { forwardRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Booking } from '../api/types';
import { useI18n } from '../i18n/I18nContext';
import { formatIstDate, formatIstTime } from '../utils/datetime';
import { Button } from './ui/Button';
import { CheckCircleIcon } from './ui/Icons';

interface BookingConfirmationProps {
  booking: Booking;
}

/**
 * Confirmation banner that receives keyboard focus after a booking succeeds,
 * offers 1-click ID copy, and links directly to `/my-bookings?phone=...`.
 */
export const BookingConfirmation = forwardRef<HTMLElement, BookingConfirmationProps>(
  function BookingConfirmation({ booking }, ref) {
    const { t, dateLocale } = useI18n();
    const [copied, setCopied] = useState(false);

    async function handleCopyId() {
      try {
        await navigator.clipboard.writeText(booking.id);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      } catch {
        setCopied(false);
      }
    }

    return (
      <section
        ref={ref}
        tabIndex={-1}
        aria-labelledby="booking-confirmed-heading"
        className="rounded-2xl border border-emerald-300 bg-emerald-50 p-5 text-emerald-950 shadow-sm"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <CheckCircleIcon className="mt-0.5 h-6 w-6 shrink-0 text-emerald-800" />
            <div>
              <h2 id="booking-confirmed-heading" className="text-base font-bold">
                {t.bookingConfirmedTitle(booking.id)}
              </h2>
              <p className="mt-1 text-sm text-emerald-900">
                {t.bookingConfirmedDetail(
                  booking.rooms,
                  booking.guestHouseName,
                  booking.roomType,
                  formatIstDate(booking.date, dateLocale),
                  formatIstTime(booking.checkInTime, dateLocale)
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void handleCopyId()}
            >
              {copied ? t.bookingIdCopied : t.btnCopyBookingId}
            </Button>
            <Link
              to={`/my-bookings?phone=${encodeURIComponent(booking.phone)}`}
              className="inline-flex min-h-[36px] shrink-0 items-center justify-center rounded-lg bg-emerald-800 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-900"
            >
              {t.btnViewInMyBookings}
            </Link>
          </div>
        </div>
      </section>
    );
  }
);
