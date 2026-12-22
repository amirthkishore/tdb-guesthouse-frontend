import { appEnv } from '../config/env';
import {
  buildIstDateTimeIso,
  getIstTimeHHMM,
  getUpcomingNightDateKeys,
} from '../utils/datetime';
import type { Booking, GuestHouse, RoomTypeAvailability } from './types';

export const DEMO_DEVOTEE_PHONE = appEnv.demoDevoteePhone;

export const SEED_GUEST_HOUSES: GuestHouse[] = [
  {
    id: 'sannidhanam',
    name: 'Sannidhanam Pilgrim Rest House',
    location: 'Sannidhanam',
    distanceFromTemple: '200 m from Temple',
  },
  {
    id: 'pamba',
    name: 'Pamba Devaswom Guest House',
    location: 'Pamba',
    distanceFromTemple: '400 m from KSRTC Stand',
  },
  {
    id: 'nilakkal',
    name: 'Nilakkal Transit Lodge',
    location: 'Nilakkal',
    distanceFromTemple: '1.2 km from Base Camp',
  },
];

interface RoomTemplate {
  suffix: string;
  roomType: string;
  totalRooms: number;
  pricePerNightInr: number;
  checkInHHMM: string;
}

const ROOM_TEMPLATES: Record<string, RoomTemplate[]> = {
  sannidhanam: [
    {
      suffix: 'non-ac-double',
      roomType: 'Non-AC Double',
      totalRooms: 10,
      pricePerNightInr: 600,
      checkInHHMM: '14:00',
    },
    {
      suffix: 'ac-family',
      roomType: 'AC Family Suite',
      totalRooms: 4,
      pricePerNightInr: 1600,
      checkInHHMM: '14:00',
    },
    {
      suffix: 'dorm-bed',
      roomType: 'Pilgrim Dormitory (4-Bed)',
      totalRooms: 12,
      pricePerNightInr: 400,
      checkInHHMM: '12:00',
    },
  ],
  pamba: [
    {
      suffix: 'standard-twin',
      roomType: 'Standard Twin',
      totalRooms: 8,
      pricePerNightInr: 550,
      checkInHHMM: '13:00',
    },
    {
      suffix: 'deluxe-double',
      roomType: 'Deluxe Double (AC)',
      totalRooms: 6,
      pricePerNightInr: 1300,
      checkInHHMM: '14:00',
    },
  ],
  nilakkal: [
    {
      suffix: 'transit-double',
      roomType: 'Transit Double',
      totalRooms: 15,
      pricePerNightInr: 450,
      checkInHHMM: '15:00',
    },
    {
      suffix: 'family-quad',
      roomType: 'Family Quad Room',
      totalRooms: 5,
      pricePerNightInr: 1100,
      checkInHHMM: '15:00',
    },
  ],
};

function getPastCheckInHHMMForToday(now: Date): string {
  // Always pick a check-in time on today's IST date that is strictly <= now.
  const currentHHMM = getIstTimeHHMM(now);
  return currentHHMM > '05:00' ? '05:00' : '00:00';
}

export interface SeedState {
  guestHouses: GuestHouse[];
  rooms: RoomTypeAvailability[];
  bookings: Booking[];
  nightDates: string[];
}

export function createSeedState(now: Date = new Date()): SeedState {
  const nightDates = getUpcomingNightDateKeys(7, now);
  const pastTodayHHMM = getPastCheckInHHMMForToday(now);
  const rooms: RoomTypeAvailability[] = [];

  for (const guestHouse of SEED_GUEST_HOUSES) {
    const templates = ROOM_TEMPLATES[guestHouse.id] ?? [];
    nightDates.forEach((date, dayIndex) => {
      // Leave Nilakkal's final night empty so the "no data" empty state is reachable.
      if (guestHouse.id === 'nilakkal' && dayIndex === nightDates.length - 1) {
        return;
      }

      for (const tpl of templates) {
        const isToday = dayIndex === 0;
        const checkInTime = buildIstDateTimeIso(
          date,
          isToday ? pastTodayHHMM : tpl.checkInHHMM
        );

        let remainingRooms = tpl.totalRooms;

        if (guestHouse.id === 'sannidhanam' && dayIndex === 1 && tpl.suffix === 'non-ac-double') {
          remainingRooms = 8; // Matches acceptance criterion: 8 remaining -> book 2 -> 6 remaining
        } else if (
          guestHouse.id === 'sannidhanam' &&
          dayIndex === 1 &&
          tpl.suffix === 'ac-family'
        ) {
          remainingRooms = 0; // Fully booked example
        } else if (
          guestHouse.id === 'pamba' &&
          dayIndex === 1 &&
          tpl.suffix === 'deluxe-double'
        ) {
          remainingRooms = 0; // Fully booked example
        } else if (
          guestHouse.id === 'sannidhanam' &&
          dayIndex === 2 &&
          tpl.suffix === 'non-ac-double'
        ) {
          remainingRooms = tpl.totalRooms - 2; // Consistent with seeded confirmed booking below
        } else if (
          guestHouse.id === 'pamba' &&
          dayIndex === 0 &&
          tpl.suffix === 'standard-twin'
        ) {
          remainingRooms = tpl.totalRooms - 1; // Consistent with seeded past booking below
        } else {
          remainingRooms = Math.max(1, tpl.totalRooms - ((dayIndex + 1) % 3));
        }

        rooms.push({
          id: `${guestHouse.id}-${date}-${tpl.suffix}`,
          guestHouseId: guestHouse.id,
          date,
          roomType: tpl.roomType,
          totalRooms: tpl.totalRooms,
          remainingRooms,
          checkInTime,
          pricePerNightInr: tpl.pricePerNightInr,
        });
      }
    });
  }

  const today = nightDates[0]!;
  const dayTwo = nightDates[2]!;

  const bookings: Booking[] = [
    {
      id: 'TDB-1001',
      guestHouseId: 'sannidhanam',
      guestHouseName: 'Sannidhanam Pilgrim Rest House',
      date: dayTwo,
      roomTypeId: `sannidhanam-${dayTwo}-non-ac-double`,
      roomType: 'Non-AC Double',
      checkInTime: buildIstDateTimeIso(dayTwo, '14:00'),
      devoteeName: 'Arjun Nair',
      phone: DEMO_DEVOTEE_PHONE,
      rooms: 2,
      status: 'confirmed',
      createdAt: new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'TDB-1002',
      guestHouseId: 'pamba',
      guestHouseName: 'Pamba Devaswom Guest House',
      date: today,
      roomTypeId: `pamba-${today}-standard-twin`,
      roomType: 'Standard Twin',
      checkInTime: buildIstDateTimeIso(today, pastTodayHHMM),
      devoteeName: 'Arjun Nair',
      phone: DEMO_DEVOTEE_PHONE,
      rooms: 1,
      status: 'confirmed',
      createdAt: new Date(now.getTime() - 36 * 60 * 60 * 1000).toISOString(),
    },
  ];

  return {
    guestHouses: SEED_GUEST_HOUSES.map((gh) => ({ ...gh })),
    rooms,
    bookings,
    nightDates,
  };
}
