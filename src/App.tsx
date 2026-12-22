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
import { MockApiControl } from './components/MockApiControl';
import { MyBookings } from './components/MyBookings';
import { RoomList } from './components/RoomList';
import { useUrlFilters } from './hooks/useUrlFilters';
import { formatIstDate, formatIstTime } from './utils/datetime';

type ActiveView = 'book' | 'bookings';

export default function App() {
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
  const [resetVersion, setResetVersion] = useState(0);
  const roomsRequestIdRef = useRef(0);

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
  }

  function handleResetData() {
    const nextDates = getAvailableNightDates();
    const nextDate = nextDates[1] ?? nextDates[0] ?? '';
    setNightDates(nextDates);
    setSelectedRoomId(null);
    setLastBooking(null);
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
      <Header />
      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6">
        <nav aria-label="Primary sections" className="flex gap-2 border-b border-sandal-200 pb-3">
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
            Room Availability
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
            My Bookings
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
              <section className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-emerald-950">
                <h2 className="text-base font-bold">
                  Booking Confirmed — {lastBooking.id}
                </h2>
                <p className="mt-1 text-sm">
                  {lastBooking.rooms} room(s) booked at{' '}
                  <strong>{lastBooking.guestHouseName}</strong> ({lastBooking.roomType}) for{' '}
                  {formatIstDate(lastBooking.date)}, check-in{' '}
                  {formatIstTime(lastBooking.checkInTime)}.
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
