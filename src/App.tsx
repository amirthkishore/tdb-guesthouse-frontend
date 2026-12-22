import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getAvailableNightDates,
  getGuestHouses,
  getRooms,
} from './api/mockApi';
import type { Booking, GuestHouse, RoomTypeAvailability } from './api/types';
import { BookingForm } from './components/BookingForm';
import { FilterBar } from './components/FilterBar';
import { Header } from './components/Header';
import { LanguageSwitch } from './components/LanguageSwitch';
import { MockApiControl } from './components/MockApiControl';
import { MyBookings } from './components/MyBookings';
import { RoomList } from './components/RoomList';
import { useUrlFilters } from './hooks/useUrlFilters';
import { I18nProvider, useI18n } from './i18n/I18nContext';
import { formatIstDate, formatIstTime } from './utils/datetime';

type ActiveView = 'book' | 'bookings';

function AppContent() {
  const { t, dateLocale } = useI18n();
  const [activeView, setActiveView] = useState<ActiveView>('book');
  const [nightDates, setNightDates] = useState<string[]>(() =>
    getAvailableNightDates()
  );
  const [guestHouses, setGuestHouses] = useState<GuestHouse[]>([]);
  const [loadingGuestHouses, setLoadingGuestHouses] = useState(true);
  const [guestHouseError, setGuestHouseError] = useState<string | null>(null);

  const [rooms, setRooms] = useState<RoomTypeAvailability[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [roomsError, setRoomsError] = useState<string | null>(null);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [lastBooking, setLastBooking] = useState<Booking | null>(null);
  const [statusAnnouncement, setStatusAnnouncement] = useState('');
  const [resetVersion, setResetVersion] = useState(0);

  const roomsRequestIdRef = useRef(0);
  const confirmationRef = useRef<HTMLElement | null>(null);

  const handlePopState = useCallback(() => {
    setLastBooking(null);
    setSelectedRoomId(null);
  }, []);

  const {
    guestHouseId: urlGuestHouseId,
    date: urlDate,
    setFilters,
  } = useUrlFilters(handlePopState);

  const defaultDate = nightDates[1] ?? nightDates[0] ?? '';
  const selectedDate =
    urlDate && nightDates.includes(urlDate) ? urlDate : defaultDate;
  const selectedGuestHouseId =
    guestHouses.length > 0
      ? guestHouses.some((gh) => gh.id === urlGuestHouseId)
        ? urlGuestHouseId
        : guestHouses[0]!.id
      : '';

  const loadGuestHouses = useCallback(async () => {
    setLoadingGuestHouses(true);
    setGuestHouseError(null);
    try {
      const data = await getGuestHouses();
      setGuestHouses(data);
    } catch (error) {
      setGuestHouseError(
        error instanceof Error ? error.message : 'Unable to load guest houses.'
      );
    } finally {
      setLoadingGuestHouses(false);
    }
  }, []);

  useEffect(() => {
    if (loadingGuestHouses || guestHouses.length === 0) return;
    const validGuestHouse =
      urlGuestHouseId && guestHouses.some((gh) => gh.id === urlGuestHouseId)
        ? urlGuestHouseId
        : guestHouses[0]!.id;
    const validDate =
      urlDate && nightDates.includes(urlDate) ? urlDate : defaultDate;

    if (validGuestHouse !== urlGuestHouseId || validDate !== urlDate) {
      setFilters(
        { guestHouseId: validGuestHouse, date: validDate },
        { replace: true }
      );
    }
  }, [
    loadingGuestHouses,
    guestHouses,
    nightDates,
    urlGuestHouseId,
    urlDate,
    defaultDate,
    setFilters,
  ]);

  const loadRooms = useCallback(async (guestHouseId: string, date: string) => {
    const requestId = ++roomsRequestIdRef.current;
    if (!guestHouseId || !date) {
      setRooms([]);
      setLoadingRooms(false);
      return;
    }
    setLoadingRooms(true);
    setRoomsError(null);
    setSelectedRoomId(null);
    try {
      const data = await getRooms(guestHouseId, date);
      if (requestId !== roomsRequestIdRef.current) {
        return;
      }
      setRooms(data);
    } catch (error) {
      if (requestId !== roomsRequestIdRef.current) {
        return;
      }
      setRooms([]);
      setRoomsError(
        error instanceof Error ? error.message : 'Unable to load room availability.'
      );
    } finally {
      if (requestId === roomsRequestIdRef.current) {
        setLoadingRooms(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadGuestHouses();
  }, [loadGuestHouses]);

  useEffect(() => {
    if (selectedGuestHouseId && selectedDate) {
      void loadRooms(selectedGuestHouseId, selectedDate);
    }
  }, [selectedGuestHouseId, selectedDate, resetVersion, loadRooms]);

  useEffect(() => {
    if (lastBooking && confirmationRef.current) {
      confirmationRef.current.focus();
    }
  }, [lastBooking]);

  function handleSelectGuestHouse(id: string) {
    setLastBooking(null);
    setSelectedRoomId(null);
    setFilters({ guestHouseId: id, date: selectedDate });
  }

  function handleSelectDate(date: string) {
    setLastBooking(null);
    setSelectedRoomId(null);
    setFilters({ guestHouseId: selectedGuestHouseId, date });
  }

  function handleBookingSuccess(booking: Booking) {
    setLastBooking(booking);
    setRooms((current) =>
      current.map((room) =>
        room.id === booking.roomTypeId
          ? {
              ...room,
              remainingRooms: Math.max(0, room.remainingRooms - booking.rooms),
            }
          : room
      )
    );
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
    setRooms((current) =>
      current.map((room) =>
        room.id === booking.roomTypeId
          ? {
              ...room,
              remainingRooms: Math.min(
                room.totalRooms,
                room.remainingRooms + booking.rooms
              ),
            }
          : room
      )
    );
    setStatusAnnouncement(t.cancelSuccessAnnouncement(booking.id));
  }

  function handleResetData() {
    const nextDates = getAvailableNightDates();
    const nextDate = nextDates[1] ?? nextDates[0] ?? '';
    setNightDates(nextDates);
    setSelectedRoomId(null);
    setLastBooking(null);
    setStatusAnnouncement('');
    setFilters(
      { guestHouseId: selectedGuestHouseId || undefined, date: nextDate },
      { replace: true }
    );
    setResetVersion((version) => version + 1);
    void loadGuestHouses();
  }

  const selectedGuestHouse =
    guestHouses.find((gh) => gh.id === selectedGuestHouseId) ?? null;
  const selectedRoom =
    rooms.find((room) => room.id === selectedRoomId) ?? null;

  return (
    <div className="min-h-screen bg-sandal-50">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-maroon-700 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        {t.skipToContent}
      </a>

      {/* Persistent live region so screen readers announce booking & cancellation outcomes. */}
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

      <main id="main-content" tabIndex={-1} className="mx-auto max-w-5xl space-y-6 px-4 py-6">
        <nav
          aria-label={t.primaryNavLabel}
          className="flex gap-2 border-b border-sandal-200 pb-3"
        >
          <button
            type="button"
            aria-current={activeView === 'book' ? 'page' : undefined}
            onClick={() => setActiveView('book')}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
              activeView === 'book'
                ? 'bg-maroon-700 text-white'
                : 'border border-sandal-200 bg-white text-stone-800 hover:bg-sandal-100'
            }`}
          >
            {t.navRoomAvailability}
          </button>
          <button
            type="button"
            aria-current={activeView === 'bookings' ? 'page' : undefined}
            onClick={() => setActiveView('bookings')}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
              activeView === 'bookings'
                ? 'bg-maroon-700 text-white'
                : 'border border-sandal-200 bg-white text-stone-800 hover:bg-sandal-100'
            }`}
          >
            {t.navMyBookings}
          </button>
        </nav>

        {activeView === 'book' ? (
          <>
            <FilterBar
              guestHouses={guestHouses}
              nightDates={nightDates}
              selectedGuestHouseId={selectedGuestHouseId}
              selectedDate={selectedDate}
              loadingGuestHouses={loadingGuestHouses}
              guestHouseError={guestHouseError}
              onSelectGuestHouse={handleSelectGuestHouse}
              onSelectDate={handleSelectDate}
              onRetryGuestHouses={() => void loadGuestHouses()}
            />

            {lastBooking ? (
              <section
                ref={confirmationRef}
                tabIndex={-1}
                aria-labelledby="booking-confirmed-heading"
                className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-emerald-950"
              >
                <h2 id="booking-confirmed-heading" className="text-base font-bold">
                  {t.bookingConfirmedTitle(lastBooking.id)}
                </h2>
                <p className="mt-1 text-sm">
                  {t.bookingConfirmedDetail(
                    lastBooking.rooms,
                    lastBooking.guestHouseName,
                    lastBooking.roomType,
                    formatIstDate(lastBooking.date, dateLocale),
                    formatIstTime(lastBooking.checkInTime, dateLocale)
                  )}
                </p>
              </section>
            ) : null}

            <RoomList
              rooms={rooms}
              selectedRoomId={selectedRoomId}
              loading={loadingRooms}
              error={roomsError}
              hasSelection={Boolean(selectedGuestHouseId && selectedDate)}
              onSelectRoom={(room) => {
                setLastBooking(null);
                setSelectedRoomId(room.id);
              }}
              onRetry={() => void loadRooms(selectedGuestHouseId, selectedDate)}
            />

            {selectedGuestHouse && selectedRoom ? (
              <BookingForm
                key={selectedRoom.id}
                guestHouse={selectedGuestHouse}
                room={selectedRoom}
                onBookingSuccess={handleBookingSuccess}
              />
            ) : null}
          </>
        ) : (
          <MyBookings onBookingCancelled={handleBookingCancelled} />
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
