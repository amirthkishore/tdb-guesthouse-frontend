import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

export interface UrlFilterState {
  guestHouseId: string;
  date: string;
}

const GUEST_HOUSE_PARAM = 'guestHouse';
const DATE_PARAM = 'date';

/**
 * Syncs selected guest house and night with React Router URL search parameters
 * (`?guestHouse=...&date=...`), giving automatic refresh persistence and
 * browser Back/Forward history support.
 */
export function useUrlFilters() {
  const [searchParams, setSearchParams] = useSearchParams();

  const guestHouseId = searchParams.get(GUEST_HOUSE_PARAM) ?? '';
  const date = searchParams.get(DATE_PARAM) ?? '';

  const setFilters = useCallback(
    (partial: Partial<UrlFilterState>, options?: { replace?: boolean }) => {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current);

          if ('guestHouseId' in partial) {
            if (partial.guestHouseId) {
              next.set(GUEST_HOUSE_PARAM, partial.guestHouseId);
            } else {
              next.delete(GUEST_HOUSE_PARAM);
            }
          }

          if ('date' in partial) {
            if (partial.date) {
              next.set(DATE_PARAM, partial.date);
            } else {
              next.delete(DATE_PARAM);
            }
          }

          return next;
        },
        { replace: options?.replace ?? false }
      );
    },
    [setSearchParams]
  );

  return {
    guestHouseId,
    date,
    setFilters,
  };
}
