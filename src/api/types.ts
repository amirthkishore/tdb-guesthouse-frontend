export interface GuestHouse {
  id: string;
  name: string;
  location: string;
  distanceFromTemple: string;
}

export interface RoomTypeAvailability {
  id: string;
  guestHouseId: string;
  date: string; // YYYY-MM-DD (IST)
  roomType: string;
  totalRooms: number;
  remainingRooms: number;
  checkInTime: string; // ISO-8601 with +05:30 offset
  pricePerNightInr: number;
}

export type BookingStatus = 'confirmed' | 'cancelled';

export type GovernmentIdType =
  | 'aadhaar'
  | 'voter_id'
  | 'passport'
  | 'driving_licence';

export interface Booking {
  id: string;
  guestHouseId: string;
  guestHouseName: string;
  date: string; // YYYY-MM-DD (IST)
  roomTypeId: string;
  roomType: string;
  checkInTime: string; // ISO-8601 with +05:30 offset
  devoteeName: string;
  phone: string; // Normalized 10-digit Indian mobile number
  rooms: number;
  governmentIdType?: GovernmentIdType;
  governmentIdMasked?: string;
  email?: string;
  status: BookingStatus;
  createdAt: string; // ISO-8601
}

export interface CreateBookingRequest {
  guestHouseId: string;
  date: string;
  roomTypeId: string;
  devoteeName: string;
  phone: string;
  rooms: number;
  governmentIdType?: GovernmentIdType;
  governmentIdNumber?: string;
  email?: string;
  idempotencyKey?: string;
}

export type ApiErrorCode =
  | 'NETWORK_ERROR'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'CHECK_IN_PASSED'
  | 'INSUFFICIENT_ROOMS'
  | 'ALREADY_CANCELLED'
  | 'IDEMPOTENCY_CONFLICT';

export class ApiError extends Error {
  readonly code: ApiErrorCode;

  constructor(code: ApiErrorCode, message: string) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
  }
}

export interface MockApiConfig {
  minLatencyMs: number;
  maxLatencyMs: number;
  failureRate: number; // 0 to 1
  failNextBookingAfterCommit: boolean;
}
