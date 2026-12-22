import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import type { Booking, GuestHouse, RoomTypeAvailability } from '../api/types';
import { BookingConfirmation } from '../components/BookingConfirmation';
import { FilterBar } from '../components/FilterBar';
import { RoomList } from '../components/RoomList';
import { StepIndicator } from '../components/StepIndicator';
import { PageLoader } from '../components/ui/PageLoader';
import { useI18n } from '../i18n/I18nContext';

// Code-split the booking dialog and form; preload on hover/focus for instant open.
const loadModal = () => import('../components/ui/Modal');
const loadBookingForm = () => import('../components/BookingForm');

const LazyModal = lazy(() => loadModal().then((mod) => ({ default: mod.Modal })));
const LazyBookingForm = lazy(() =>
  loadBookingForm().then((mod) => ({ default: mod.BookingForm }))
);

function preloadBookingPopup() {
  void loadModal();
  void loadBookingForm();
}

interface RoomAvailabilityPageProps {
  nightDates: string[];
  guestHouses: GuestHouse[];
  selectedGuestHouseId: string;
  selectedDate: string;
  selectedGuestHouse: GuestHouse | null;
  loadingGuestHouses: boolean;
  guestHouseError: string | null;
  rooms: RoomTypeAvailability[];
  loadingRooms: boolean;
  roomsError: string | null;
  lastBooking: Booking | null;
  onClearLastBooking: () => void;
  onSelectGuestHouse: (id: string) => void;
  onSelectDate: (date: string) => void;
  onRetryGuestHouses: () => void;
  onRetryRooms: () => void;
  onBookingSuccess: (booking: Booking) => void;
}

export function RoomAvailabilityPage({
  nightDates,
  guestHouses,
  selectedGuestHouseId,
  selectedDate,
  selectedGuestHouse,
  loadingGuestHouses,
  guestHouseError,
  rooms,
  loadingRooms,
  roomsError,
  lastBooking,
  onClearLastBooking,
  onSelectGuestHouse,
  onSelectDate,
  onRetryGuestHouses,
  onRetryRooms,
  onBookingSuccess,
}: RoomAvailabilityPageProps) {
  const { t } = useI18n();
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const confirmationRef = useRef<HTMLElement | null>(null);

  const selectedRoom = rooms.find((room) => room.id === selectedRoomId) ?? null;

  // Clear modal selection if filters change or navigating via browser Back/Forward.
  useEffect(() => {
    setSelectedRoomId(null);
    setBookingSubmitting(false);
  }, [selectedGuestHouseId, selectedDate]);

  // Move keyboard/screen-reader focus to the confirmation card after booking succeeds.
  useEffect(() => {
    if (lastBooking && confirmationRef.current) {
      confirmationRef.current.focus();
    }
  }, [lastBooking]);

  const handleSuccess = useCallback(
    (booking: Booking) => {
      setBookingSubmitting(false);
      setSelectedRoomId(null);
      onBookingSuccess(booking);
    },
    [onBookingSuccess]
  );

  const handleSelectRoom = useCallback(
    (room: RoomTypeAvailability) => {
      onClearLastBooking();
      setSelectedRoomId(room.id);
    },
    [onClearLastBooking]
  );

  const currentStep: 1 | 2 | 3 | 4 = lastBooking
    ? 4
    : selectedRoom
      ? 3
      : selectedGuestHouseId && selectedDate
        ? 2
        : 1;

  return (
    <div className="space-y-6">
      <StepIndicator currentStep={currentStep} />

      <FilterBar
        guestHouses={guestHouses}
        nightDates={nightDates}
        selectedGuestHouseId={selectedGuestHouseId}
        selectedDate={selectedDate}
        loadingGuestHouses={loadingGuestHouses}
        guestHouseError={guestHouseError}
        onSelectGuestHouse={(id) => {
          setSelectedRoomId(null);
          setBookingSubmitting(false);
          onSelectGuestHouse(id);
        }}
        onSelectDate={(date) => {
          setSelectedRoomId(null);
          setBookingSubmitting(false);
          onSelectDate(date);
        }}
        onRetryGuestHouses={onRetryGuestHouses}
      />

      {lastBooking ? (
        <BookingConfirmation ref={confirmationRef} booking={lastBooking} />
      ) : null}

      <RoomList
        rooms={rooms}
        selectedRoomId={selectedRoomId}
        loading={loadingRooms}
        error={roomsError}
        hasSelection={Boolean(selectedGuestHouseId && selectedDate)}
        onSelectRoom={handleSelectRoom}
        onRoomIntent={preloadBookingPopup}
        onRetry={onRetryRooms}
      />

      {selectedGuestHouse && selectedRoom ? (
        <Suspense
          fallback={<PageLoader message={t.loadingBookingForm} />}
        >
          <LazyModal
            title={t.bookingFormHeading}
            titleId="booking-modal-title"
            closeLabel={t.closeBookingModal}
            closeDisabled={bookingSubmitting}
            onClose={() => setSelectedRoomId(null)}
          >
            <LazyBookingForm
              key={selectedRoom.id}
              guestHouse={selectedGuestHouse}
              room={selectedRoom}
              onBookingSuccess={handleSuccess}
              onSubmittingChange={setBookingSubmitting}
            />
          </LazyModal>
        </Suspense>
      ) : null}
    </div>
  );
}
