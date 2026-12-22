import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { configureMockApi, getAvailableNightDates, resetMockApi } from '../api/mockApi';
import App from '../App';
import { formatIstDate } from '../utils/datetime';

describe('P5 – Accessibility and Malayalam', () => {
  beforeEach(() => {
    resetMockApi();
    configureMockApi({ minLatencyMs: 0, maxLatencyMs: 0, failureRate: 0 });
  });

  it('completes booking using keyboard alone, announces result, and moves focus to confirmation', async () => {
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText('Non-AC Double');

    // Focus room select button via keyboard and press Enter.
    const card = screen.getByText('Non-AC Double').closest('li')!;
    const selectButton = within(card).getByRole('button', { name: 'Select Room' });
    selectButton.focus();
    await user.keyboard('{Enter}');

    const nameField = await screen.findByLabelText('Devotee Name');
    const phoneField = screen.getByLabelText('Phone Number');
    const roomsField = screen.getByLabelText('Number of Rooms');
    const govIdTypeField = screen.getByLabelText('Government ID Type');
    const govIdNumberField = screen.getByLabelText('Government ID Number');
    const emailField = screen.getByLabelText('Email ID (Optional)');

    // Verify all fields have accessible labels and can be filled via keyboard.
    nameField.focus();
    await user.keyboard('Lakshmi Menon');
    await user.tab();
    expect(phoneField).toHaveFocus();
    await user.keyboard('9447123456');
    await user.tab();
    expect(roomsField).toHaveFocus();
    await user.keyboard('{Control>}a{/Control}2');
    await user.tab();
    expect(govIdTypeField).toHaveFocus();
    await user.tab();
    expect(govIdNumberField).toHaveFocus();
    await user.keyboard('456789012345');
    await user.tab();
    expect(emailField).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Book Rooms' })).toHaveFocus();
    await user.keyboard('{Enter}');

    const confirmation = await screen.findByRole('region', {
      name: /Booking Confirmed/i,
    });
    expect(confirmation).toBeInTheDocument();
    await waitFor(() => {
      expect(confirmation).toHaveFocus();
    });

    const liveStatus = screen.getByRole('status');
    expect(liveStatus).toHaveTextContent(/Booking Confirmed/i);
  });

  it('announces booking errors via an alert live region', async () => {
    const user = userEvent.setup();
    render(<App />);

    const card = (await screen.findByText('Non-AC Double')).closest('li')!;
    await user.click(within(card).getByRole('button', { name: 'Select Room' }));
    await user.type(await screen.findByLabelText('Devotee Name'), 'Suresh Kumar');
    await user.type(screen.getByLabelText('Phone Number'), '9447000111');
    await user.type(screen.getByLabelText('Government ID Number'), '567890123456');

    act(() => {
      configureMockApi({ failureRate: 1 });
    });
    await user.click(screen.getByRole('button', { name: 'Book Rooms' }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/Temporary network error/i);
  });

  it('switches UI labels, buttons, and date formatting to Malayalam and persists the choice', async () => {
    const user = userEvent.setup();
    const dates = getAvailableNightDates();
    const sampleDate = dates[1]!;

    const { unmount } = render(<App />);
    await screen.findByText('Non-AC Double');

    const englishDateLabel = formatIstDate(sampleDate, 'en-IN');
    const malayalamDateLabel = formatIstDate(sampleDate, 'ml-IN');
    expect(malayalamDateLabel).not.toBe(englishDateLabel);

    expect(
      screen.getByRole('option', { name: englishDateLabel })
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'മലയാളം' }));

    expect(document.documentElement.lang).toBe('ml');
    expect(
      screen.getByRole('heading', { name: 'അതിഥി മന്ദിരം മുറി ബുക്കിംഗ്' })
    ).toBeInTheDocument();
    expect(screen.getByLabelText('അതിഥി മന്ദിരം')).toBeInTheDocument();
    expect(screen.getByLabelText('രാത്രി (IST)')).toBeInTheDocument();
    expect(
      screen.getByRole('option', { name: malayalamDateLabel })
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole('button', { name: 'മുറി തിരഞ്ഞെടുക്കുക' }).length
    ).toBeGreaterThan(0);

    // Remounting should remember the Malayalam preference from localStorage.
    unmount();
    render(<App />);
    expect(
      await screen.findByRole('heading', { name: 'അതിഥി മന്ദിരം മുറി ബുക്കിംഗ്' })
    ).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('ml');
  });

  it('exposes accessible labels on My Bookings phone field', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('link', { name: 'My Bookings' }));
    expect(await screen.findByLabelText('Mobile Number')).toBeInTheDocument();
  });
});
