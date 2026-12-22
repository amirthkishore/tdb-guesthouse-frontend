import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { configureMockApi, resetMockApi } from '../api/mockApi';
import App from '../App';

describe('Booking popup modal', () => {
  beforeEach(() => {
    resetMockApi();
    configureMockApi({ minLatencyMs: 0, maxLatencyMs: 0, failureRate: 0 });
  });

  it('opens a dialog modal on Select Room, focuses Devotee Name, and restores focus on Escape', async () => {
    const user = userEvent.setup();
    render(<App />);

    const card = (await screen.findByText('Non-AC Double')).closest('li')!;
    const selectButton = within(card).getByRole('button', { name: 'Select Room' });

    await user.click(selectButton);

    const dialog = await screen.findByRole('dialog', { name: 'Book Selected Room' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    await waitFor(() => {
      expect(screen.getByLabelText('Devotee Name')).toHaveFocus();
    });

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(selectButton).toHaveFocus();
  });

  it('closes the modal on close button click', async () => {
    const user = userEvent.setup();
    render(<App />);

    const card = (await screen.findByText('Non-AC Double')).closest('li')!;
    await user.click(within(card).getByRole('button', { name: 'Select Room' }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Close booking dialog' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('closes the modal after successful booking and moves focus to confirmation', async () => {
    const user = userEvent.setup();
    render(<App />);

    const card = (await screen.findByText('Non-AC Double')).closest('li')!;
    await user.click(within(card).getByRole('button', { name: 'Select Room' }));

    await user.type(await screen.findByLabelText('Devotee Name'), 'Karthik Nair');
    await user.type(screen.getByLabelText('Phone Number'), '9447112233');
    await user.type(screen.getByLabelText('Government ID Number'), '678901234567');
    await user.click(screen.getByRole('button', { name: 'Book Rooms' }));

    const confirmation = await screen.findByRole('region', {
      name: /Booking Confirmed/i,
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() => {
      expect(confirmation).toHaveFocus();
    });
  });
});
