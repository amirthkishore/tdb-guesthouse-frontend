import { forwardRef } from 'react';
import type { Booking } from '../api/types';
import { useI18n } from '../i18n/I18nContext';
import { formatIstDate, formatIstTime } from '../utils/datetime';
import { Button } from './ui/Button';
import { CheckCircleIcon } from './ui/Icons';

interface BookingConfirmationProps {
  booking: Booking;
  onViewMyBookings: (phone: string) => void;
}

/**
 * Confirmation banner that receives keyboard focus after a booking succeeds
 * and lets the devotee jump directly to My Bookings for that phone number.
 */
export const BookingConfirmation = forwardRef<HTMLElement, BookingConfirmationProps>(
  function BookingConfirmation({ booking, onViewMyBookings }, ref) {
    const { t, dateLocale } = useI18n();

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

          <Button
            variant="secondary"
            size="sm"
            onClick={() => onViewMyBookings(booking.phone)}
          >
            {t.btnViewInMyBookings}
          </Button>
        </div>
      </section>
    );
  }
);
