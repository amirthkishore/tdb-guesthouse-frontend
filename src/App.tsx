import { useCallback, useEffect, useState } from 'react';
import { getAvailableNightDates, getGuestHouses } from './api/mockApi';
import type { GuestHouse } from './api/types';
import { FilterBar } from './components/FilterBar';
import { Header } from './components/Header';
import { MockApiControl } from './components/MockApiControl';

export default function App() {
  const [nightDates, setNightDates] = useState<string[]>(() =>
    getAvailableNightDates()
  );
  const [guestHouses, setGuestHouses] = useState<GuestHouse[]>([]);
  const [loadingGuestHouses, setLoadingGuestHouses] = useState(true);
  const [guestHouseError, setGuestHouseError] = useState<string | null>(null);

  const [selectedGuestHouseId, setSelectedGuestHouseId] = useState('');
  const [selectedDate, setSelectedDate] = useState(() => nightDates[1] ?? nightDates[0] ?? '');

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

  useEffect(() => {
    void loadGuestHouses();
  }, [loadGuestHouses]);

  function handleResetData() {
    const nextDates = getAvailableNightDates();
    setNightDates(nextDates);
    setSelectedDate(nextDates[1] ?? nextDates[0] ?? '');
    void loadGuestHouses();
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
      </main>
      <MockApiControl onResetData={handleResetData} />
    </div>
  );
}
