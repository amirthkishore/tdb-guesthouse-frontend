import { normalizePhone } from '../api/mockApi';

export interface BookingFormValues {
  devoteeName: string;
  phone: string;
  rooms: string;
}

export interface BookingFieldErrors {
  devoteeName?: string;
  phone?: string;
  rooms?: string;
}

export function validateBookingForm(
  values: BookingFormValues,
  remainingRooms: number
): BookingFieldErrors {
  const errors: BookingFieldErrors = {};

  if (values.devoteeName.trim().length < 2) {
    errors.devoteeName = 'Please enter the devotee name (at least 2 characters).';
  }

  const normalizedPhone = normalizePhone(values.phone);
  if (normalizedPhone.length !== 10) {
    errors.phone = 'Please enter a valid 10-digit mobile number.';
  }

  const parsedRooms = Number(values.rooms);
  if (
    values.rooms.trim() === '' ||
    !Number.isInteger(parsedRooms) ||
    parsedRooms < 1
  ) {
    errors.rooms = 'Enter a whole number of rooms (at least 1).';
  } else if (parsedRooms > remainingRooms) {
    errors.rooms = `Only ${remainingRooms} room(s) remaining. Please reduce the number of rooms.`;
  }

  return errors;
}
