import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getAvailableNightDates,
  getGuestHouses,
  getRooms,
} from '../api/mockApi';
import type { GuestHouse, RoomTypeAvailability } from '../api/types';

interface UseGuestHouseAvailabilityParams {
  urlGuestHouseId: string;
  urlDate: string;
  syncUrlFilters: boolean;
  onNormalizeFilters: (next: { guestHouseId: string; date: string }) => void;
}

/**
 * Owns guest house list, night dates, room availability fetching,
 * URL fallback normalization, and stale-response cancellation via request ID.
 */
export function useGuestHouseAvailability({
  urlGuestHouseId,
  urlDate,
  syncUrlFilters,
  onNormalizeFilters,
}: UseGuestHouseAvailabilityParams) {
  const [nightDates, setNightDates] = useState<string[]>(() =>
    getAvailableNightDates()
  );
  const [guestHouses, setGuestHouses] = useState<GuestHouse[]>([]);
  const [loadingGuestHouses, setLoadingGuestHouses] = useState(true);
  const [guestHouseError, setGuestHouseError] = useState<string | null>(null);

  const [rooms, setRooms] = useState<RoomTypeAvailability[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [roomsError, setRoomsError] = useState<string | null>(null);
  const [resetVersion, setResetVersion] = useState(0);

  // Monotonic counters ensure slow older responses never overwrite newer state.
  const guestHousesRequestIdRef = useRef(0);
  const roomsRequestIdRef = useRef(0);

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
    const requestId = ++guestHousesRequestIdRef.current;
    setLoadingGuestHouses(true);
    setGuestHouseError(null);
    try {
      const data = await getGuestHouses();
      if (requestId !== guestHousesRequestIdRef.current) return;
      setGuestHouses(data);
    } catch (error) {
      if (requestId !== guestHousesRequestIdRef.current) return;
      setGuestHouseError(
        error instanceof Error ? error.message : 'Unable to load guest houses.'
      );
    } finally {
      if (requestId === guestHousesRequestIdRef.current) {
        setLoadingGuestHouses(false);
      }
    }
  }, []);

  const loadRooms = useCallback(async (guestHouseId: string, date: string) => {
    const requestId = ++roomsRequestIdRef.current;
    if (!guestHouseId || !date) {
      setRooms([]);
      setLoadingRooms(false);
      return;
    }

    setLoadingRooms(true);
    setRoomsError(null);
    try {
      const data = await getRooms(guestHouseId, date);
      if (requestId !== roomsRequestIdRef.current) return;
      setRooms(data);
    } catch (error) {
      if (requestId !== roomsRequestIdRef.current) return;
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

  // Normalize missing or invalid URL query params only on the `/` availability route.
  useEffect(() => {
    if (!syncUrlFilters || loadingGuestHouses || guestHouses.length === 0) return;

    const validGuestHouse =
      urlGuestHouseId && guestHouses.some((gh) => gh.id === urlGuestHouseId)
        ? urlGuestHouseId
        : guestHouses[0]!.id;
    const validDate =
      urlDate && nightDates.includes(urlDate) ? urlDate : defaultDate;

    if (validGuestHouse !== urlGuestHouseId || validDate !== urlDate) {
      onNormalizeFilters({ guestHouseId: validGuestHouse, date: validDate });
    }
  }, [
    syncUrlFilters,
    loadingGuestHouses,
    guestHouses,
    nightDates,
    urlGuestHouseId,
    urlDate,
    defaultDate,
    onNormalizeFilters,
  ]);

  useEffect(() => {
    if (selectedGuestHouseId && selectedDate) {
      void loadRooms(selectedGuestHouseId, selectedDate);
    }
  }, [selectedGuestHouseId, selectedDate, resetVersion, loadRooms]);

  const adjustRemainingRooms = useCallback((roomTypeId: string, delta: number) => {
    setRooms((current) =>
      current.map((room) =>
        room.id === roomTypeId
          ? {
              ...room,
              remainingRooms: Math.max(
                0,
                Math.min(room.totalRooms, room.remainingRooms + delta)
              ),
            }
          : room
      )
    );
  }, []);

  const resetAll = useCallback(() => {
    const nextDates = getAvailableNightDates();
    const nextDate = nextDates[1] ?? nextDates[0] ?? '';
    setNightDates(nextDates);
    setResetVersion((version) => version + 1);
    void loadGuestHouses();
    return {
      guestHouseId: selectedGuestHouseId,
      date: nextDate,
    };
  }, [loadGuestHouses, selectedGuestHouseId]);

  return {
    nightDates,
    guestHouses,
    loadingGuestHouses,
    guestHouseError,
    selectedGuestHouseId,
    selectedDate,
    selectedGuestHouse:
      guestHouses.find((gh) => gh.id === selectedGuestHouseId) ?? null,
    rooms,
    loadingRooms,
    roomsError,
    reloadGuestHouses: loadGuestHouses,
    reloadRooms: loadRooms,
    adjustRemainingRooms,
    resetAll,
  };
}
