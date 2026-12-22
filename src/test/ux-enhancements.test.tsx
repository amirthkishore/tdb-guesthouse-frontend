import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as mockApi from '../api/mockApi';
import App from '../App';

describe('UX enhancements and reusable flow', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockApi.resetMockApi();
    mockApi.configureMockApi({ minLatencyMs: 0, maxLatencyMs: 0, failureRate: 0 });
  });

  it('hands off directly from booking confirmation to My Bookings without refetching on language toggle', async () => {
    const user = userEvent.setup();
    const getBookingsSpy = vi.spyOn(mockApi, 'getBookings');

    render(<App />);

    const card = (await screen.findByText('Non-AC Double')).closest('li')!;
    expect(screen.getByText('Pick Room')).toHaveAttribute('aria-current', 'step');

    await user.click(within(card).getByRole('button', { name: 'Select Room' }));
    expect(screen.getByText('Enter Details')).toHaveAttribute('aria-current', 'step');

    await user.type(await screen.findByLabelText('Devotee Name'), 'Priya Nair');
    await user.type(screen.getByLabelText('Phone Number'), '9447555666');
    await user.type(screen.getByLabelText('Government ID Number'), '890123456789');
    await user.click(screen.getByRole('button', { name: 'Book Rooms' }));

    const viewBookingsLink = await screen.findByRole('link', {
      name: 'View in My Bookings',
    });
    await user.click(viewBookingsLink);

    expect(window.location.pathname).toBe('/my-bookings');
    expect(await screen.findByText('Priya Nair', { exact: false })).toBeInTheDocument();
    expect(getBookingsSpy).toHaveBeenCalledTimes(1);

    // Switching language should translate the view without refetching bookings.
    await user.click(screen.getByRole('button', { name: 'മലയാളം' }));
    expect(
      screen.getByRole('heading', { name: 'എന്റെ ബുക്കിംഗുകൾ' })
    ).toBeInTheDocument();
    expect(getBookingsSpy).toHaveBeenCalledTimes(1);
  });

  it('loads sample bookings in one click with the demo phone shortcut', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('link', { name: 'My Bookings' }));
    await user.click(await screen.findByRole('button', { name: 'Use demo phone' }));

    expect(await screen.findByText('TDB-1001')).toBeInTheDocument();
    expect(screen.getByText('TDB-1002')).toBeInTheDocument();
  });
});
