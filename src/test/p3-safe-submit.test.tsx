import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as mockApi from '../api/mockApi';
import App from '../App';

describe('P3 – Safe Submit', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockApi.resetMockApi();
    mockApi.configureMockApi({ minLatencyMs: 0, maxLatencyMs: 0, failureRate: 0 });
  });

  it('creates only one booking when Book is double-clicked', async () => {
    const user = userEvent.setup();
    const realCreateBooking = mockApi.createBooking;
    const createSpy = vi
      .spyOn(mockApi, 'createBooking')
      .mockImplementation(async (request) => {
        await new Promise((resolve) => setTimeout(resolve, 120));
        return realCreateBooking(request);
      });

    render(<App />);

    const card = (await screen.findByText('Non-AC Double')).closest('li')!;
    await user.click(within(card).getByRole('button', { name: 'Select Room' }));

    await user.type(await screen.findByLabelText('Devotee Name'), 'Ananya Pillai');
    await user.type(screen.getByLabelText('Phone Number'), '9998887776');
    const roomsInput = screen.getByLabelText('Number of Rooms');
    await user.clear(roomsInput);
    await user.type(roomsInput, '2');
    await user.type(screen.getByLabelText('Government ID Number'), '123456789012');

    const submitButton = screen.getByRole('button', { name: 'Book Rooms' });
    await user.dblClick(submitButton);

    expect(
      await screen.findByRole('heading', { name: /Booking Confirmed/i })
    ).toBeInTheDocument();
    expect(createSpy).toHaveBeenCalledTimes(1);
    expect(within(card).getByText('6 of 10')).toBeInTheDocument();

    const saved = await mockApi.getBookings('9998887776');
    expect(saved).toHaveLength(1);
  });

  it('keeps form values after a network failure and succeeds on retry', async () => {
    const user = userEvent.setup();
    render(<App />);

    const card = (await screen.findByText('Non-AC Double')).closest('li')!;
    await user.click(within(card).getByRole('button', { name: 'Select Room' }));

    const nameInput = await screen.findByLabelText('Devotee Name');
    const phoneInput = screen.getByLabelText('Phone Number');
    const roomsInput = screen.getByLabelText('Number of Rooms');
    const govIdInput = screen.getByLabelText('Government ID Number');

    await user.type(nameInput, 'Vishnu Das');
    await user.type(phoneInput, '9887766554');
    await user.clear(roomsInput);
    await user.type(roomsInput, '2');
    await user.type(govIdInput, '234567890123');

    act(() => {
      mockApi.configureMockApi({ failureRate: 1 });
    });
    await user.click(screen.getByRole('button', { name: 'Book Rooms' }));

    expect(await screen.findByText(/Temporary network error/i)).toBeInTheDocument();
    expect(nameInput).toHaveValue('Vishnu Das');
    expect(phoneInput).toHaveValue('9887766554');
    expect(roomsInput).toHaveValue(2);

    act(() => {
      mockApi.configureMockApi({ failureRate: 0 });
    });
    await user.click(screen.getByRole('button', { name: 'Retry Booking' }));

    expect(
      await screen.findByRole('heading', { name: /Booking Confirmed/i })
    ).toBeInTheDocument();
    expect(within(card).getByText('6 of 10')).toBeInTheDocument();
  });

  it('does not duplicate a booking when retrying after a post-commit drop', async () => {
    const user = userEvent.setup();
    render(<App />);

    const card = (await screen.findByText('Non-AC Double')).closest('li')!;
    await user.click(within(card).getByRole('button', { name: 'Select Room' }));

    await user.type(await screen.findByLabelText('Devotee Name'), 'Devika Nair');
    await user.type(screen.getByLabelText('Phone Number'), '9776655443');
    const roomsInput = screen.getByLabelText('Number of Rooms');
    await user.clear(roomsInput);
    await user.type(roomsInput, '2');
    await user.type(screen.getByLabelText('Government ID Number'), '345678901234');

    act(() => {
      mockApi.configureMockApi({ failNextBookingAfterCommit: true });
    });
    await user.click(screen.getByRole('button', { name: 'Book Rooms' }));

    expect(
      await screen.findByText(/Connection dropped while waiting for confirmation/i)
    ).toBeInTheDocument();

    // One-shot drop toggle must uncheck itself once fired so UI stays synced.
    const dropCheckbox = screen.getByLabelText(
      'Drop next booking response after commit'
    );
    expect(dropCheckbox).not.toBeChecked();

    // Form still retains values.
    expect(screen.getByLabelText('Devotee Name')).toHaveValue('Devika Nair');
    expect(screen.getByLabelText('Phone Number')).toHaveValue('9776655443');
    expect(screen.getByLabelText('Number of Rooms')).toHaveValue(2);

    // Retry must return the original booking rather than double-booking.
    await user.click(screen.getByRole('button', { name: 'Retry Booking' }));

    expect(
      await screen.findByRole('heading', { name: /Booking Confirmed/i })
    ).toBeInTheDocument();
    expect(within(card).getByText('6 of 10')).toBeInTheDocument();

    const bookings = await mockApi.getBookings('9776655443');
    expect(bookings).toHaveLength(1);
    expect(bookings[0]!.rooms).toBe(2);
  });
});
