import type { GovernmentIdType } from '../api/types';

export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits;
}

export interface BookingFormValues {
  devoteeName: string;
  phone: string;
  rooms: string;
  governmentIdType: GovernmentIdType;
  governmentIdNumber: string;
  email: string;
}

export interface BookingFieldErrors {
  devoteeName?: string;
  phone?: string;
  rooms?: string;
  governmentIdNumber?: string;
  email?: string;
}

export interface ValidationMessages {
  nameRequired: string;
  phoneInvalid: string;
  roomsWholeNumber: string;
  roomsExceeds: (remaining: number) => string;
  govIdRequired: string;
  govIdInvalidAadhaar: string;
  govIdInvalidGeneral: string;
  emailInvalid: string;
}

const DEFAULT_MESSAGES: ValidationMessages = {
  nameRequired: 'Please enter the devotee name (at least 2 characters).',
  phoneInvalid: 'Please enter a valid 10-digit mobile number.',
  roomsWholeNumber: 'Enter a whole number of rooms (at least 1).',
  roomsExceeds: (remaining) =>
    `Only ${remaining} room(s) remaining. Please reduce the number of rooms.`,
  govIdRequired: 'Please enter your government ID number.',
  govIdInvalidAadhaar: 'Aadhaar number must contain exactly 12 digits.',
  govIdInvalidGeneral: 'Please enter a valid government ID number.',
  emailInvalid: 'Please enter a valid email address or leave it blank.',
};

export function normalizeGovernmentId(
  idType: GovernmentIdType,
  raw: string
): string {
  if (idType === 'aadhaar') {
    return raw.replace(/\D/g, '');
  }
  return raw.replace(/[\s-]/g, '').toUpperCase();
}

/** Masks sensitive ID numbers so only the last 4 characters are stored/displayed. */
export function maskGovernmentId(
  idType: GovernmentIdType,
  raw: string
): string {
  const normalized = normalizeGovernmentId(idType, raw);
  if (normalized.length <= 4) {
    return normalized;
  }
  const lastFour = normalized.slice(-4);
  if (idType === 'aadhaar') {
    return `XXXX XXXX ${lastFour}`;
  }
  return `${'•'.repeat(Math.min(6, normalized.length - 4))}${lastFour}`;
}

export function isValidEmail(raw: string): boolean {
  const trimmed = raw.trim();
  if (trimmed === '') return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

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

  const normalizedId = normalizeGovernmentId(
    values.governmentIdType,
    values.governmentIdNumber
  );
  if (normalizedId.length === 0) {
    errors.governmentIdNumber = messages.govIdRequired;
  } else if (values.governmentIdType === 'aadhaar') {
    if (normalizedId.length !== 12) {
      errors.governmentIdNumber = messages.govIdInvalidAadhaar;
    }
  } else if (values.governmentIdType === 'voter_id') {
    if (!/^[A-Z0-9]{6,15}$/.test(normalizedId)) {
      errors.governmentIdNumber = messages.govIdInvalidGeneral;
    }
  } else if (values.governmentIdType === 'passport') {
    if (!/^[A-Z0-9]{6,12}$/.test(normalizedId)) {
      errors.governmentIdNumber = messages.govIdInvalidGeneral;
    }
  } else if (!/^[A-Z0-9]{8,20}$/.test(normalizedId)) {
    errors.governmentIdNumber = messages.govIdInvalidGeneral;
  }

  if (!isValidEmail(values.email)) {
    errors.email = messages.emailInvalid;
  }

  return errors;
}
