import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { configureMockApi, resetMockApi } from '../api/mockApi';
import App from '../App';

describe('Government ID card and optional Email ID', () => {
  beforeEach(() => {
    resetMockApi();
    configureMockApi({ minLatencyMs: 0, maxLatencyMs: 0, failureRate: 0 });
  });

  it('requires a valid government ID and rejects invalid email when provided', async () => {
    const user = userEvent.setup();
    render(<App />);

    const card = (await screen.findByText('Non-AC Double')).closest('li')!;
    await user.click(within(card).getByRole('button', { name: 'Select Room' }));

    await user.type(await screen.findByLabelText('Devotee Name'), 'Gokul Raj');
    await user.type(screen.getByLabelText('Phone Number'), '9447666777');
    await user.type(screen.getByLabelText('Email ID (Optional)'), 'not-an-email');
    await user.click(screen.getByRole('button', { name: 'Book Rooms' }));

    expect(
      screen.getByText('Please enter your government ID number.')
    ).toBeInTheDocument();
    expect(
      screen.getByText('Please enter a valid email address or leave it blank.')
    ).toBeInTheDocument();

    // Invalid Aadhaar length must be rejected.
    await user.type(screen.getByLabelText('Government ID Number'), '12345');
    await user.click(screen.getByRole('button', { name: 'Book Rooms' }));
    expect(
      screen.getByText('Aadhaar number must contain exactly 12 digits.')
    ).toBeInTheDocument();
  });

  it('masks the stored government ID and displays optional email on My Bookings', async () => {
    const user = userEvent.setup();
    render(<App />);

    const card = (await screen.findByText('Non-AC Double')).closest('li')!;
    await user.click(within(card).getByRole('button', { name: 'Select Room' }));

    await user.type(await screen.findByLabelText('Devotee Name'), 'Neha Menon');
    await user.type(screen.getByLabelText('Phone Number'), '9447888111');
    await user.type(
      screen.getByLabelText('Government ID Number'),
      '1234 5678 9012'
    );
    await user.type(
      screen.getByLabelText('Email ID (Optional)'),
      'neha.menon@example.com'
    );
    await user.click(screen.getByRole('button', { name: 'Book Rooms' }));

    await user.click(
      await screen.findByRole('link', { name: 'View in My Bookings' })
    );

    expect(await screen.findByText('Aadhaar Card (XXXX XXXX 9012)')).toBeInTheDocument();
    expect(screen.queryByText(/1234 5678 9012/)).not.toBeInTheDocument();
    expect(screen.getByText('neha.menon@example.com')).toBeInTheDocument();
  });
});
