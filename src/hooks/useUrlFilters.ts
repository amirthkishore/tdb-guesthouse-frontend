import { useCallback, useEffect, useState } from 'react';

export interface UrlFilterState {
  guestHouseId: string;
  date: string;
}

const GUEST_HOUSE_PARAM = 'guestHouse';
const DATE_PARAM = 'date';

function readFiltersFromUrl(): UrlFilterState {
  if (typeof window === 'undefined') {
    return { guestHouseId: '', date: '' };
  }
  const params = new URLSearchParams(window.location.search);
  return {
    guestHouseId: params.get(GUEST_HOUSE_PARAM) ?? '',
    date: params.get(DATE_PARAM) ?? '',
  };
}

function buildSearchString(next: UrlFilterState): string {
  const params = new URLSearchParams(window.location.search);
  if (next.guestHouseId) {
    params.set(GUEST_HOUSE_PARAM, next.guestHouseId);
  } else {
    params.delete(GUEST_HOUSE_PARAM);
  }
  if (next.date) {
    params.set(DATE_PARAM, next.date);
  } else {
    params.delete(DATE_PARAM);
  }
  const query = params.toString();
  return query ? `?${query}` : '';
}

export function useUrlFilters(onPopState?: () => void) {
  const [filters, setFiltersState] = useState<UrlFilterState>(readFiltersFromUrl);

  useEffect(() => {
    function handlePopState() {
      setFiltersState(readFiltersFromUrl());
      onPopState?.();
    }
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [onPopState]);

  const setFilters = useCallback(
    (partial: Partial<UrlFilterState>, options?: { replace?: boolean }) => {
      setFiltersState((current) => {
        const next: UrlFilterState = {
          guestHouseId: partial.guestHouseId ?? current.guestHouseId,
          date: partial.date ?? current.date,
        };
        const nextSearch = buildSearchString(next);
        if (window.location.search !== nextSearch) {
          const nextUrl = `${window.location.pathname}${nextSearch}${window.location.hash}`;
          if (options?.replace) {
            window.history.replaceState({}, '', nextUrl);
          } else {
            window.history.pushState({}, '', nextUrl);
          }
        }
        return next;
      });
    },
    []
  );

  return {
    guestHouseId: filters.guestHouseId,
    date: filters.date,
    setFilters,
  };
}
