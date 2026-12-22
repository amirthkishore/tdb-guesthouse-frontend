import { appEnv } from '../config/env';
import { isCheckInPassed } from '../utils/datetime';
import {
  isValidEmail,
  maskGovernmentId,
  normalizeGovernmentId,
  normalizePhone,
} from '../utils/validation';
import { createSeedState } from './seed';
import {
  ApiError,
  type Booking,
  type CreateBookingRequest,
  type GuestHouse,
  type MockApiConfig,
  type RoomTypeAvailability,
} from './types';

export { normalizePhone };

const DEFAULT_CONFIG: MockApiConfig = {
  minLatencyMs: appEnv.mockApi.minLatencyMs,
  maxLatencyMs: appEnv.mockApi.maxLatencyMs,
  failureRate: appEnv.mockApi.failureRate,
  failNextBookingAfterCommit: false,
};

let config: MockApiConfig = { ...DEFAULT_CONFIG };
let state = createSeedState();
let bookingSequence = 1003;
const idempotencyStore = new Map<string, Booking>();
const configListeners = new Set<(next: MockApiConfig) => void>();

function notifyConfigListeners(): void {
  const snapshot = { ...config };
  configListeners.forEach((listener) => listener(snapshot));
}

/** Subscribes UI controls (such as MockApiControl) to runtime config changes. */
export function subscribeMockApiConfig(
  listener: (next: MockApiConfig) => void
): () => void {
  configListeners.add(listener);
  return () => {
    configListeners.delete(listener);
  };
}

function wait(ms: number): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getRandomLatencyMs(): number {
  const min = Math.max(0, config.minLatencyMs);
  const max = Math.max(min, config.maxLatencyMs);
  return Math.floor(min + Math.random() * (max - min + 1));
}

async function simulateNetwork(operation: string): Promise<void> {
  await wait(getRandomLatencyMs());
  if (Math.random() < config.failureRate) {
    throw new ApiError(
      'NETWORK_ERROR',
      `Temporary network error while trying to ${operation}. Please try again.`
    );
  }
}

export function getMockApiConfig(): MockApiConfig {
  return { ...config };
}

export function configureMockApi(partial: Partial<MockApiConfig>): void {
  config = { ...config, ...partial };
  notifyConfigListeners();
}

export function resetMockApi(now: Date = new Date()): void {
  state = createSeedState(now);
  bookingSequence = 1003;
  idempotencyStore.clear();
  config = { ...DEFAULT_CONFIG };
  notifyConfigListeners();
}

export function getAvailableNightDates(): string[] {
  return [...state.nightDates];
}

export async function getGuestHouses(): Promise<GuestHouse[]> {
  await simulateNetwork('load guest houses');
  return state.guestHouses.map((gh) => ({ ...gh }));
}

export async function getRooms(
  guestHouseId: string,
  date: string
): Promise<RoomTypeAvailability[]> {
  await simulateNetwork('load room availability');
  return state.rooms
    .filter((room) => room.guestHouseId === guestHouseId && room.date === date)
    .map((room) => ({ ...room }));
}

export async function createBooking(request: CreateBookingRequest): Promise<Booking> {
  await simulateNetwork('create booking');

  const trimmedName = request.devoteeName.trim();
  const normalizedPhone = normalizePhone(request.phone);

  if (request.idempotencyKey) {
    const existing = idempotencyStore.get(request.idempotencyKey);
    if (existing) {
      const sameIntent =
        existing.guestHouseId === request.guestHouseId &&
        existing.date === request.date &&
        existing.roomTypeId === request.roomTypeId &&
        existing.phone === normalizedPhone &&
        existing.rooms === request.rooms;
      if (!sameIntent) {
        throw new ApiError(
          'IDEMPOTENCY_CONFLICT',
          'This booking attempt already succeeded with different details. Please refresh availability before starting a new booking.'
        );
      }
      return { ...existing };
    }
  }

  if (trimmedName.length < 2) {
    throw new ApiError('VALIDATION_ERROR', 'Please enter a valid devotee name.');
  }
  if (normalizedPhone.length !== 10) {
    throw new ApiError('VALIDATION_ERROR', 'Please enter a valid 10-digit mobile number.');
  }
  if (!Number.isInteger(request.rooms) || request.rooms < 1) {
    throw new ApiError('VALIDATION_ERROR', 'Number of rooms must be at least 1.');
  }
  if (request.email && !isValidEmail(request.email)) {
    throw new ApiError('VALIDATION_ERROR', 'Please enter a valid email address.');
  }
  if (request.governmentIdType && request.governmentIdNumber) {
    const normalizedId = normalizeGovernmentId(
      request.governmentIdType,
      request.governmentIdNumber
    );
    if (request.governmentIdType === 'aadhaar' && normalizedId.length !== 12) {
      throw new ApiError('VALIDATION_ERROR', 'Aadhaar number must contain 12 digits.');
    }
  }

  const room = state.rooms.find(
    (entry) =>
      entry.id === request.roomTypeId &&
      entry.guestHouseId === request.guestHouseId &&
      entry.date === request.date
  );
  if (!room) {
    throw new ApiError('NOT_FOUND', 'Selected room type was not found for this night.');
  }

  if (isCheckInPassed(room.checkInTime)) {
    throw new ApiError(
      'CHECK_IN_PASSED',
      'Check-in time for this night has already passed.'
    );
  }

  if (request.rooms > room.remainingRooms) {
    throw new ApiError(
      'INSUFFICIENT_ROOMS',
      `Only ${room.remainingRooms} room(s) remaining for ${room.roomType}.`
    );
  }

  const guestHouse = state.guestHouses.find((gh) => gh.id === request.guestHouseId);
  if (!guestHouse) {
    throw new ApiError('NOT_FOUND', 'Selected guest house was not found.');
  }

  room.remainingRooms -= request.rooms;

  const trimmedEmail = request.email?.trim() || undefined;
  const maskedGovId =
    request.governmentIdType && request.governmentIdNumber?.trim()
      ? maskGovernmentId(request.governmentIdType, request.governmentIdNumber)
      : undefined;

  const booking: Booking = {
    id: `TDB-${bookingSequence++}`,
    guestHouseId: guestHouse.id,
    guestHouseName: guestHouse.name,
    date: request.date,
    roomTypeId: room.id,
    roomType: room.roomType,
    checkInTime: room.checkInTime,
    devoteeName: trimmedName,
    phone: normalizedPhone,
    rooms: request.rooms,
    governmentIdType: maskedGovId ? request.governmentIdType : undefined,
    governmentIdMasked: maskedGovId,
    email: trimmedEmail,
    status: 'confirmed',
    createdAt: new Date().toISOString(),
  };

  state.bookings.unshift(booking);
  if (request.idempotencyKey) {
    idempotencyStore.set(request.idempotencyKey, booking);
  }

  if (config.failNextBookingAfterCommit) {
    config.failNextBookingAfterCommit = false;
    notifyConfigListeners();
    throw new ApiError(
      'NETWORK_ERROR',
      'Connection dropped while waiting for confirmation. Retry safely — your booking will not be duplicated.'
    );
  }

  return { ...booking };
}

export async function getBookings(phone: string): Promise<Booking[]> {
  await simulateNetwork('load bookings');
  const normalizedPhone = normalizePhone(phone);
  if (normalizedPhone.length !== 10) {
    throw new ApiError('VALIDATION_ERROR', 'Please enter a valid 10-digit mobile number.');
  }
  return state.bookings
    .filter((booking) => booking.phone === normalizedPhone)
    .map((booking) => ({ ...booking }));
}

export async function cancelBooking(bookingId: string): Promise<Booking> {
  await simulateNetwork('cancel booking');
  const booking = state.bookings.find((entry) => entry.id === bookingId);
  if (!booking) {
    throw new ApiError('NOT_FOUND', 'Booking not found.');
  }
  if (booking.status === 'cancelled') {
    throw new ApiError('ALREADY_CANCELLED', 'This booking is already cancelled.');
  }
  if (isCheckInPassed(booking.checkInTime)) {
    throw new ApiError(
      'CHECK_IN_PASSED',
      'Cancellation is closed because the check-in time has already passed.'
    );
  }

  booking.status = 'cancelled';
  const room = state.rooms.find((entry) => entry.id === booking.roomTypeId);
  if (room) {
    room.remainingRooms = Math.min(room.totalRooms, room.remainingRooms + booking.rooms);
  }

  return { ...booking };
}
