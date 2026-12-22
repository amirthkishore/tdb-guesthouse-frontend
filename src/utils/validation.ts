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

export interface ValidationMessages {
  nameRequired: string;
  phoneInvalid: string;
  roomsWholeNumber: string;
  roomsExceeds: (remaining: number) => string;
}

const DEFAULT_MESSAGES: ValidationMessages = {
  nameRequired: 'Please enter the devotee name (at least 2 characters).',
  phoneInvalid: 'Please enter a valid 10-digit mobile number.',
  roomsWholeNumber: 'Enter a whole number of rooms (at least 1).',
  roomsExceeds: (remaining) =>
    `Only ${remaining} room(s) remaining. Please reduce the number of rooms.`,
};

export function validateBookingForm(
  values: BookingFormValues,
  remainingRooms: number,
  messages: ValidationMessages = DEFAULT_MESSAGES
): BookingFieldErrors {
  const errors: BookingFieldErrors = {};

  if (values.devoteeName.trim().length < 2) {
    errors.devoteeName = messages.nameRequired;
  }

  const normalizedPhone = normalizePhone(values.phone);
  if (normalizedPhone.length !== 10) {
    errors.phone = messages.phoneInvalid;
  }

  const parsedRooms = Number(values.rooms);
  if (
    values.rooms.trim() === '' ||
    !Number.isInteger(parsedRooms) ||
    parsedRooms < 1
  ) {
    errors.rooms = messages.roomsWholeNumber;
  } else if (parsedRooms > remainingRooms) {
    errors.rooms = messages.roomsExceeds(remainingRooms);
  }

  return errors;
}
