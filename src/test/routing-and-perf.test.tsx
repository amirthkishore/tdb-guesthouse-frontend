import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { configureMockApi, resetMockApi } from '../api/mockApi';
import { DEMO_DEVOTEE_PHONE } from '../api/seed';
import App from '../App';

describe('BrowserRouter routes, booking badge, and status filters', () => {
  beforeEach(() => {
    resetMockApi();
    configureMockApi({ minLatencyMs: 0, maxLatencyMs: 0, failureRate: 0 });
  });

  it('loads /my-bookings directly from URL phone param without overwriting query string', async () => {
    window.history.replaceState({}, '', `/my-bookings?phone=${DEMO_DEVOTEE_PHONE}`);
    render(<App />);

    expect(await screen.findByText('TDB-1001')).toBeInTheDocument();
    expect(screen.getByText('TDB-1002')).toBeInTheDocument();
    expect(window.location.pathname).toBe('/my-bookings');
    expect(window.location.search).toBe(`?phone=${DEMO_DEVOTEE_PHONE}`);
  });

  it('redirects unknown paths to the home availability page', async () => {
    window.history.replaceState({}, '', '/non-existent-route');
    render(<App />);

    expect(await screen.findByText('Non-AC Double')).toBeInTheDocument();
    expect(window.location.pathname).toBe('/');
  });

  it('filters bookings by status pills and updates session count badge on My Bookings link', async () => {
    const user = userEvent.setup();
    render(<App />);

    const card = (await screen.findByText('Non-AC Double')).closest('li')!;
    await user.click(within(card).getByRole('button', { name: 'Select Room' }));
    await user.type(await screen.findByLabelText('Devotee Name'), 'Asha Nair');
    await user.type(screen.getByLabelText('Phone Number'), '9447222333');
    await user.type(screen.getByLabelText('Government ID Number'), '789012345678');
    await user.click(screen.getByRole('button', { name: 'Book Rooms' }));

    expect(
      await screen.findByRole('heading', { name: /Booking Confirmed/i })
    ).toBeInTheDocument();

    // Session badge appears on the My Bookings navigation link.
    const primaryNav = screen.getByRole('navigation', { name: 'Primary sections' });
    const myBookingsLink = within(primaryNav).getByRole('link', { name: /My Bookings/i });
    expect(within(myBookingsLink).getByText('1')).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'View in My Bookings' }));
    expect(await screen.findByText('Asha Nair', { exact: false })).toBeInTheDocument();

    // Cancel the newly created booking and verify status filter pills update.
    await user.click(screen.getByRole('button', { name: 'Cancel Booking' }));
    await user.click(screen.getByRole('button', { name: 'Confirm Cancel' }));

    expect(
      await screen.findByRole('button', { name: 'Confirmed (0)' })
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cancelled (1)' }));
    expect(screen.getByText('Asha Nair', { exact: false })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Confirmed (0)' }));
    expect(screen.getByText('No bookings match this filter.')).toBeInTheDocument();

    // Session badge drops back down once cancelled.
    expect(within(myBookingsLink).queryByText('1')).not.toBeInTheDocument();
  });
});
