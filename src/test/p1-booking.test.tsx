import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { configureMockApi, getAvailableNightDates, resetMockApi } from '../api/mockApi';
import App from '../App';

describe('P1 – Room List and Booking Form', () => {
  beforeEach(() => {
    resetMockApi();
    configureMockApi({ minLatencyMs: 0, maxLatencyMs: 0, failureRate: 0 });
  });

  it('books 2 rooms from 8 remaining and shows 6 remaining afterwards', async () => {
    const user = userEvent.setup();
    render(<App />);

    const nonAcCard = await screen.findByText('Non-AC Double');
    const cardItem = nonAcCard.closest('li');
    expect(cardItem).not.toBeNull();
    expect(within(cardItem!).getByText('8 of 10')).toBeInTheDocument();

    await user.click(within(cardItem!).getByRole('button', { name: 'Select Room' }));

    await user.type(await screen.findByLabelText('Devotee Name'), 'Meera Krishnan');
    await user.type(screen.getByLabelText('Phone Number'), '9876501234');
    const roomsInput = screen.getByLabelText('Number of Rooms');
    await user.clear(roomsInput);
    await user.type(roomsInput, '2');
    await user.type(screen.getByLabelText('Government ID Number'), '1234 5678 9012');

    await user.click(screen.getByRole('button', { name: 'Book Rooms' }));

    expect(
      await screen.findByRole('heading', { name: /Booking Confirmed/i })
    ).toBeInTheDocument();
    expect(within(cardItem!).getByText('6 of 10')).toBeInTheDocument();
  });

  it('blocks booking more rooms than remain with inline validation', async () => {
    const user = userEvent.setup();
    render(<App />);

    const nonAcCard = await screen.findByText('Non-AC Double');
    const cardItem = nonAcCard.closest('li')!;
    await user.click(within(cardItem).getByRole('button', { name: 'Select Room' }));

    await user.type(await screen.findByLabelText('Devotee Name'), 'Rahul Menon');
    await user.type(screen.getByLabelText('Phone Number'), '9123456789');
    const roomsInput = screen.getByLabelText('Number of Rooms');
    await user.clear(roomsInput);
    await user.type(roomsInput, '9');
    await user.type(screen.getByLabelText('Government ID Number'), '123456789012');

    await user.click(screen.getByRole('button', { name: 'Book Rooms' }));

    expect(
      await screen.findByText(/Only 8 room\(s\) remaining/i)
    ).toBeInTheDocument();
    expect(within(cardItem).getByText('8 of 10')).toBeInTheDocument();
  });

  it('disables fully booked rooms and past check-in nights', async () => {
    const user = userEvent.setup();
    render(<App />);

    const soldOutTitle = await screen.findByText('AC Family Suite');
    const soldOutItem = soldOutTitle.closest('li')!;
    expect(within(soldOutItem).getByRole('button', { name: 'Fully Booked' })).toBeDisabled();

    const dates = getAvailableNightDates();
    await user.selectOptions(screen.getByLabelText('Night (IST)'), dates[0]!);

    await waitFor(() => {
      const closedButtons = screen.getAllByRole('button', { name: 'Check-in Passed' });
      expect(closedButtons.length).toBeGreaterThan(0);
      closedButtons.forEach((button) => expect(button).toBeDisabled());
    });
  });

  it('shows empty state when a guest house night has no rooms listed', async () => {
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText('Non-AC Double');
    const dates = getAvailableNightDates();
    await user.selectOptions(screen.getByLabelText('Guest House'), 'nilakkal');
    await user.selectOptions(screen.getByLabelText('Night (IST)'), dates[dates.length - 1]!);

    expect(
      await screen.findByText(/No rooms listed for this guest house and night/i)
    ).toBeInTheDocument();
  });

  it('shows an error message with Retry when loading guest houses fails', async () => {
    const user = userEvent.setup();
    configureMockApi({ minLatencyMs: 0, maxLatencyMs: 0, failureRate: 1 });
    render(<App />);

    const retryButton = await screen.findByRole('button', { name: 'Retry' });
    expect(retryButton).toBeInTheDocument();

    act(() => {
      configureMockApi({ minLatencyMs: 0, maxLatencyMs: 0, failureRate: 0 });
    });
    await user.click(retryButton);

    expect(await screen.findByText('Non-AC Double')).toBeInTheDocument();
  });
});
