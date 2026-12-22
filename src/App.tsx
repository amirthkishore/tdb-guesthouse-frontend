import { useCallback, useEffect, useState } from 'react';
import {
  getAvailableNightDates,
  getGuestHouses,
  getRooms,
} from './api/mockApi';
import type { GuestHouse, RoomTypeAvailability } from './api/types';
import { FilterBar } from './components/FilterBar';
import { Header } from './components/Header';
import { MockApiControl } from './components/MockApiControl';
import { RoomList } from './components/RoomList';

export default function App() {
  const [nightDates, setNightDates] = useState<string[]>(() =>
    getAvailableNightDates()
  );
  const [guestHouses, setGuestHouses] = useState<GuestHouse[]>([]);
  const [loadingGuestHouses, setLoadingGuestHouses] = useState(true);
  const [guestHouseError, setGuestHouseError] = useState<string | null>(null);

  const [selectedGuestHouseId, setSelectedGuestHouseId] = useState('');
  const [selectedDate, setSelectedDate] = useState(
    () => nightDates[1] ?? nightDates[0] ?? ''
  );

  const [rooms, setRooms] = useState<RoomTypeAvailability[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [roomsError, setRoomsError] = useState<string | null>(null);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);

  const loadGuestHouses = useCallback(async () => {
    setLoadingGuestHouses(true);
    setGuestHouseError(null);
    try {
      const data = await getGuestHouses();
      setGuestHouses(data);
      setSelectedGuestHouseId((current) => {
        if (current && data.some((gh) => gh.id === current)) {
          return current;
        }
        return data[0]?.id ?? '';
      });
    } catch (error) {
      setGuestHouseError(
        error instanceof Error ? error.message : 'Unable to load guest houses.'
      );
    } finally {
      setLoadingGuestHouses(false);
    }
  }, []);

  const loadRooms = useCallback(async (guestHouseId: string, date: string) => {
    if (!guestHouseId || !date) {
      setRooms([]);
      return;
    }
    setLoadingRooms(true);
    setRoomsError(null);
    setSelectedRoomId(null);
    try {
      const data = await getRooms(guestHouseId, date);
      setRooms(data);
    } catch (error) {
      setRooms([]);
      setRoomsError(
        error instanceof Error ? error.message : 'Unable to load room availability.'
      );
    } finally {
      setLoadingRooms(false);
    }
  }, []);

  useEffect(() => {
    void loadGuestHouses();
  }, [loadGuestHouses]);

  useEffect(() => {
    if (selectedGuestHouseId && selectedDate) {
      void loadRooms(selectedGuestHouseId, selectedDate);
    }
  }, [selectedGuestHouseId, selectedDate, loadRooms]);

  function handleResetData() {
    const nextDates = getAvailableNightDates();
    const nextDate = nextDates[1] ?? nextDates[0] ?? '';
    setNightDates(nextDates);
    setSelectedDate(nextDate);
    setSelectedRoomId(null);
    void loadGuestHouses().then(() => {
      if (selectedGuestHouseId && nextDate) {
        void loadRooms(selectedGuestHouseId, nextDate);
      }
    });
  }

  return (
    <div className="min-h-screen bg-sandal-50">
      <Header />
      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6">
        <FilterBar
          guestHouses={guestHouses}
          nightDates={nightDates}
          selectedGuestHouseId={selectedGuestHouseId}
          selectedDate={selectedDate}
          loadingGuestHouses={loadingGuestHouses}
          guestHouseError={guestHouseError}
          onSelectGuestHouse={setSelectedGuestHouseId}
          onSelectDate={setSelectedDate}
          onRetryGuestHouses={() => void loadGuestHouses()}
        />

        <RoomList
          rooms={rooms}
          selectedRoomId={selectedRoomId}
          loading={loadingRooms}
          error={roomsError}
          hasSelection={Boolean(selectedGuestHouseId && selectedDate)}
          onSelectRoom={(room) => setSelectedRoomId(room.id)}
          onRetry={() => void loadRooms(selectedGuestHouseId, selectedDate)}
        />
      </main>
      <MockApiControl onResetData={handleResetData} />
    </div>
  );
}
