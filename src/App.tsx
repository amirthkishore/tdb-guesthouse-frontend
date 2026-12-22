import { useCallback, useEffect, useRef, useState } from 'react';
import type { Booking } from './api/types';
import { BookingConfirmation } from './components/BookingConfirmation';
import { BookingForm } from './components/BookingForm';
import { FilterBar } from './components/FilterBar';
import { Header } from './components/Header';
import { LanguageSwitch } from './components/LanguageSwitch';
import { MockApiControl } from './components/MockApiControl';
import { MyBookings } from './components/MyBookings';
import { RoomList } from './components/RoomList';
import { StepIndicator } from './components/StepIndicator';
import { Modal } from './components/ui/Modal';
import { useGuestHouseAvailability } from './hooks/useGuestHouseAvailability';
import { useUrlFilters } from './hooks/useUrlFilters';
import { I18nProvider, useI18n } from './i18n/I18nContext';
import { formatIstDate, formatIstTime } from './utils/datetime';

type ActiveView = 'book' | 'bookings';

function AppContent() {
  const { t, dateLocale } = useI18n();
  const [activeView, setActiveView] = useState<ActiveView>('book');
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [lastBooking, setLastBooking] = useState<Booking | null>(null);
  const [bookingsPhone, setBookingsPhone] = useState<string | null>(null);
  const [statusAnnouncement, setStatusAnnouncement] = useState('');

  const confirmationRef = useRef<HTMLElement | null>(null);

  const handlePopState = useCallback(() => {
    setLastBooking(null);
    setSelectedRoomId(null);
    setBookingSubmitting(false);
  }, []);

  const {
    guestHouseId: urlGuestHouseId,
    date: urlDate,
    setFilters,
  } = useUrlFilters(handlePopState);

  const handleNormalizeFilters = useCallback(
    (next: { guestHouseId: string; date: string }) => {
      setFilters(next, { replace: true });
    },
    [setFilters]
  );

  const availability = useGuestHouseAvailability({
    urlGuestHouseId,
    urlDate,
    onNormalizeFilters: handleNormalizeFilters,
  });

  const selectedRoom =
    availability.rooms.find((room) => room.id === selectedRoomId) ?? null;

  const currentStep: 1 | 2 | 3 | 4 = lastBooking
    ? 4
    : selectedRoom
      ? 3
      : availability.selectedGuestHouseId && availability.selectedDate
        ? 2
        : 1;

  // Move focus to the confirmation card so keyboard and screen-reader users land on the outcome.
  useEffect(() => {
    if (lastBooking && confirmationRef.current) {
      confirmationRef.current.focus();
    }
  }, [lastBooking]);

  function clearActiveSelection() {
    setLastBooking(null);
    setSelectedRoomId(null);
    setBookingSubmitting(false);
  }

  function handleSelectGuestHouse(id: string) {
    clearActiveSelection();
    setFilters({ guestHouseId: id, date: availability.selectedDate });
  }

  function handleSelectDate(date: string) {
    clearActiveSelection();
    setFilters({ guestHouseId: availability.selectedGuestHouseId, date });
  }

  function handleBookingSuccess(booking: Booking) {
    setBookingSubmitting(false);
    setSelectedRoomId(null);
    setLastBooking(booking);
    availability.adjustRemainingRooms(booking.roomTypeId, -booking.rooms);
    setStatusAnnouncement(
      `${t.bookingConfirmedTitle(booking.id)}. ${t.bookingConfirmedDetail(
        booking.rooms,
        booking.guestHouseName,
        booking.roomType,
        formatIstDate(booking.date, dateLocale),
        formatIstTime(booking.checkInTime, dateLocale)
      )}`
    );
  }

  function handleBookingCancelled(booking: Booking) {
    availability.adjustRemainingRooms(booking.roomTypeId, booking.rooms);
    setStatusAnnouncement(t.cancelSuccessAnnouncement(booking.id));
  }

  function handleViewInMyBookings(phone: string) {
    setBookingsPhone(phone);
    setActiveView('bookings');
  }

  function handleResetData() {
    clearActiveSelection();
    setBookingsPhone(null);
    setStatusAnnouncement('');
    const next = availability.resetAll();
    setFilters(
      { guestHouseId: next.guestHouseId || undefined, date: next.date },
      { replace: true }
    );
  }

  return (
    <div className="min-h-screen bg-sandal-50">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-maroon-700 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        {t.skipToContent}
      </a>

      {/* Persistent polite live region so screen readers announce outcomes immediately. */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {statusAnnouncement}
      </div>

      <Header>
        <LanguageSwitch />
      </Header>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-5xl space-y-6 px-4 py-6"
      >
        <nav
          aria-label={t.primaryNavLabel}
          className="flex flex-wrap gap-2 border-b border-sandal-200 pb-3"
        >
          <button
            type="button"
            aria-current={activeView === 'book' ? 'page' : undefined}
            onClick={() => setActiveView('book')}
            className={`min-h-[44px] rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
              activeView === 'book'
                ? 'bg-maroon-700 text-white shadow-sm'
                : 'border border-sandal-200 bg-white text-stone-800 hover:bg-sandal-100'
            }`}
          >
            {t.navRoomAvailability}
          </button>
          <button
            type="button"
            aria-current={activeView === 'bookings' ? 'page' : undefined}
            onClick={() => {
              setBookingsPhone(null);
              setActiveView('bookings');
            }}
            className={`min-h-[44px] rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
              activeView === 'bookings'
                ? 'bg-maroon-700 text-white shadow-sm'
                : 'border border-sandal-200 bg-white text-stone-800 hover:bg-sandal-100'
            }`}
          >
            {t.navMyBookings}
          </button>
        </nav>

        {activeView === 'book' ? (
          <>
            <StepIndicator currentStep={currentStep} />

            <FilterBar
              guestHouses={availability.guestHouses}
              nightDates={availability.nightDates}
              selectedGuestHouseId={availability.selectedGuestHouseId}
              selectedDate={availability.selectedDate}
              loadingGuestHouses={availability.loadingGuestHouses}
              guestHouseError={availability.guestHouseError}
              onSelectGuestHouse={handleSelectGuestHouse}
              onSelectDate={handleSelectDate}
              onRetryGuestHouses={() => void availability.reloadGuestHouses()}
            />

            {lastBooking ? (
              <BookingConfirmation
                ref={confirmationRef}
                booking={lastBooking}
                onViewMyBookings={handleViewInMyBookings}
              />
            ) : null}

            <RoomList
              rooms={availability.rooms}
              selectedRoomId={selectedRoomId}
              loading={availability.loadingRooms}
              error={availability.roomsError}
              hasSelection={Boolean(
                availability.selectedGuestHouseId && availability.selectedDate
              )}
              onSelectRoom={(room) => {
                setLastBooking(null);
                setSelectedRoomId(room.id);
              }}
              onRetry={() =>
                void availability.reloadRooms(
                  availability.selectedGuestHouseId,
                  availability.selectedDate
                )
              }
            />

            {availability.selectedGuestHouse && selectedRoom ? (
              <Modal
                title={t.bookingFormHeading}
                titleId="booking-modal-title"
                closeLabel={t.closeBookingModal}
                closeDisabled={bookingSubmitting}
                onClose={() => setSelectedRoomId(null)}
              >
                <BookingForm
                  key={selectedRoom.id}
                  guestHouse={availability.selectedGuestHouse}
                  room={selectedRoom}
                  onBookingSuccess={handleBookingSuccess}
                  onSubmittingChange={setBookingSubmitting}
                />
              </Modal>
            ) : null}
          </>
        ) : (
          <MyBookings
            initialPhone={bookingsPhone}
            onBookingCancelled={handleBookingCancelled}
          />
        )}
      </main>

      <MockApiControl onResetData={handleResetData} />
    </div>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <AppContent />
    </I18nProvider>
  );
}
