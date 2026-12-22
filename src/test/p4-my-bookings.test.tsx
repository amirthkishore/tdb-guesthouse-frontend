import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as mockApi from '../api/mockApi';
import { DEMO_DEVOTEE_PHONE } from '../api/seed';
import type { Booking } from '../api/types';
import App from '../App';
import { formatIstTime } from '../utils/datetime';

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('P4 – My Bookings and Cancellation', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockApi.resetMockApi();
    mockApi.configureMockApi({ minLatencyMs: 0, maxLatencyMs: 0, failureRate: 0 });
  });

  it('shows bookings for a phone number and blocks cancelling past check-ins with a reason', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('link', { name: 'My Bookings' }));
    await user.type(await screen.findByLabelText('Mobile Number'), DEMO_DEVOTEE_PHONE);
    await user.click(screen.getByRole('button', { name: 'View Bookings' }));

    const pastCard = (await screen.findByText('TDB-1002')).closest('li')!;
    expect(within(pastCard).getByText('Pamba Devaswom Guest House')).toBeInTheDocument();
    expect(within(pastCard).getByText('Standard Twin')).toBeInTheDocument();
    expect(within(pastCard).getByText('Confirmed')).toBeInTheDocument();
    expect(
      within(pastCard).queryByRole('button', { name: /Cancel/i })
    ).not.toBeInTheDocument();
    expect(
      within(pastCard).getByText(/check-in time has already passed/i)
    ).toBeInTheDocument();
  });

  it('marks booking as cancelled immediately and rolls back with error if API fails', async () => {
    const user = userEvent.setup();
    const deferred = createDeferred<Booking>();
    vi.spyOn(mockApi, 'cancelBooking').mockImplementation(() => deferred.promise);

    render(<App />);

    await user.click(screen.getByRole('link', { name: 'My Bookings' }));
    await user.type(await screen.findByLabelText('Mobile Number'), DEMO_DEVOTEE_PHONE);
    await user.click(screen.getByRole('button', { name: 'View Bookings' }));

    const futureCard = (await screen.findByText('TDB-1001')).closest('li')!;
    await user.click(within(futureCard).getByRole('button', { name: 'Cancel Booking' }));
    await user.click(within(futureCard).getByRole('button', { name: 'Confirm Cancel' }));

    // Immediately flips to Cancelled BEFORE the network promise settles.
    expect(within(futureCard).getByText('Cancelled')).toBeInTheDocument();
    expect(within(futureCard).getByText(/Updating server/i)).toBeInTheDocument();

    // Server fails -> must roll back to Confirmed and show an error.
    await act(async () => {
      deferred.reject(new Error('Network down'));
      await deferred.promise.catch(() => undefined);
    });

    await waitFor(() => {
      expect(within(futureCard).getByText('Confirmed')).toBeInTheDocument();
    });
    expect(
      within(futureCard).getByText(/Cancellation failed: Network down/i)
    ).toBeInTheDocument();
  });

  it('always formats timestamps in IST regardless of UTC offset', () => {
    // 08:30 UTC is 14:00 IST (2:00 pm IST).
    const formatted = formatIstTime('2026-12-23T08:30:00.000Z', 'en-IN');
    expect(formatted.toLowerCase()).toContain('2:00');
    expect(formatted.toLowerCase()).toContain('pm');
    expect(formatted).toContain('IST');
  });
});
