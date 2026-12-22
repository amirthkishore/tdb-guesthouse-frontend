import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as mockApi from '../api/mockApi';
import type { RoomTypeAvailability } from '../api/types';
import App from '../App';

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('P2 – Shareable Filters', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockApi.resetMockApi();
    mockApi.configureMockApi({ minLatencyMs: 0, maxLatencyMs: 0, failureRate: 0 });
  });

  it('opens a shared URL with the matching guest house and night', async () => {
    const dates = mockApi.getAvailableNightDates();
    const sharedDate = dates[3]!;
    window.history.replaceState(
      {},
      '',
      `/?guestHouse=pamba&date=${sharedDate}`
    );

    render(<App />);

    expect(await screen.findByText('Standard Twin')).toBeInTheDocument();
    expect(screen.getByLabelText('Guest House')).toHaveValue('pamba');
    expect(screen.getByLabelText('Night (IST)')).toHaveValue(sharedDate);
  });

  it('restores the previous selection on browser back navigation', async () => {
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText('Non-AC Double');
    const guestHouseSelect = screen.getByLabelText('Guest House');
    expect(guestHouseSelect).toHaveValue('sannidhanam');

    await user.selectOptions(guestHouseSelect, 'pamba');
    expect(await screen.findByText('Standard Twin')).toBeInTheDocument();
    expect(window.location.search).toContain('guestHouse=pamba');

    const previousUrl = window.location.search;
    // Simulate stepping back in browser history.
    act(() => {
      window.history.back();
    });

    await waitFor(() => {
      expect(window.location.search).not.toBe(previousUrl);
      expect(screen.getByLabelText('Guest House')).toHaveValue('sannidhanam');
    });
    expect(await screen.findByText('Non-AC Double')).toBeInTheDocument();
  });

  it('does not let a slow earlier response overwrite the current selection', async () => {
    const user = userEvent.setup();
    const dates = mockApi.getAvailableNightDates();
    const targetDate = dates[1]!;

    const slowSannidhanam = createDeferred<RoomTypeAvailability[]>();
    const fastPamba = createDeferred<RoomTypeAvailability[]>();

    const spy = vi.spyOn(mockApi, 'getRooms').mockImplementation((ghId) => {
      if (ghId === 'sannidhanam') return slowSannidhanam.promise;
      if (ghId === 'pamba') return fastPamba.promise;
      return Promise.resolve([]);
    });

    render(<App />);

    await waitFor(() => {
      expect(spy).toHaveBeenCalledWith('sannidhanam', targetDate);
    });

    // Quickly switch to Pamba before Sannidhanam finishes.
    await user.selectOptions(screen.getByLabelText('Guest House'), 'pamba');

    await waitFor(() => {
      expect(spy).toHaveBeenCalledWith('pamba', targetDate);
    });

    // Pamba resolves first.
    await act(async () => {
      fastPamba.resolve([
        {
          id: 'pamba-fast-room',
          guestHouseId: 'pamba',
          date: targetDate,
          roomType: 'Pamba Fast Room',
          totalRooms: 5,
          remainingRooms: 5,
          checkInTime: `${targetDate}T14:00:00+05:30`,
          pricePerNightInr: 700,
        },
      ]);
      await fastPamba.promise;
    });

    expect(await screen.findByText('Pamba Fast Room')).toBeInTheDocument();

    // Earlier Sannidhanam request resolves LATER — must be ignored.
    await act(async () => {
      slowSannidhanam.resolve([
        {
          id: 'sannidhanam-stale-room',
          guestHouseId: 'sannidhanam',
          date: targetDate,
          roomType: 'Stale Sannidhanam Room',
          totalRooms: 5,
          remainingRooms: 5,
          checkInTime: `${targetDate}T14:00:00+05:30`,
          pricePerNightInr: 600,
        },
      ]);
      await slowSannidhanam.promise;
    });

    expect(screen.getByText('Pamba Fast Room')).toBeInTheDocument();
    expect(screen.queryByText('Stale Sannidhanam Room')).not.toBeInTheDocument();
  });
});
