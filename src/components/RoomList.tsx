import type { RoomTypeAvailability } from '../api/types';
import { formatIstTime, isCheckInPassed } from '../utils/datetime';

interface RoomListProps {
  rooms: RoomTypeAvailability[];
  selectedRoomId: string | null;
  loading: boolean;
  error: string | null;
  hasSelection: boolean;
  onSelectRoom: (room: RoomTypeAvailability) => void;
  onRetry: () => void;
}

export function RoomList({
  rooms,
  selectedRoomId,
  loading,
  error,
  hasSelection,
  onSelectRoom,
  onRetry,
}: RoomListProps) {
  if (!hasSelection) {
    return null;
  }

  return (
    <section aria-labelledby="room-list-heading" className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 id="room-list-heading" className="text-lg font-bold text-stone-900">
          Available Room Types
        </h2>
        {!loading && !error && rooms.length > 0 ? (
          <span className="text-xs font-medium text-stone-600">
            {rooms.length} room type(s)
          </span>
        ) : null}
      </div>

      {loading ? (
        <div
          aria-busy="true"
          className="rounded-xl border border-sandal-200 bg-white p-6 text-center shadow-sm"
        >
          <p className="text-sm font-medium text-stone-700">
            Loading room availability...
          </p>
        </div>
      ) : error ? (
        <div className="rounded-xl border border-maroon-200 bg-maroon-50 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm font-medium text-maroon-800">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex shrink-0 items-center justify-center rounded-lg bg-maroon-700 px-4 py-2 text-sm font-medium text-white hover:bg-maroon-800"
            >
              Retry
            </button>
          </div>
        </div>
      ) : rooms.length === 0 ? (
        <div className="rounded-xl border border-dashed border-stone-300 bg-white p-6 text-center">
          <p className="text-sm font-semibold text-stone-800">
            No rooms listed for this guest house and night.
          </p>
          <p className="mt-1 text-xs text-stone-600">
            Please choose another night or guest house to check availability.
          </p>
        </div>
      ) : (
        <ul className="grid gap-3">
          {rooms.map((room) => {
            const checkInClosed = isCheckInPassed(room.checkInTime);
            const soldOut = room.remainingRooms <= 0;
            const disabled = checkInClosed || soldOut;
            const isSelected = room.id === selectedRoomId && !disabled;

            return (
              <li
                key={room.id}
                className={`rounded-xl border p-4 shadow-sm transition-colors sm:p-5 ${
                  isSelected
                    ? 'border-maroon-700 bg-maroon-50/40 ring-1 ring-maroon-700'
                    : 'border-sandal-200 bg-white'
                }`}
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-stone-900">
                        {room.roomType}
                      </h3>
                      {checkInClosed ? (
                        <span className="rounded-full bg-stone-200 px-2.5 py-0.5 text-xs font-semibold text-stone-800">
                          Check-in passed
                        </span>
                      ) : soldOut ? (
                        <span className="rounded-full bg-maroon-100 px-2.5 py-0.5 text-xs font-semibold text-maroon-800">
                          Fully booked
                        </span>
                      ) : (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-900">
                          Available
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-stone-700">
                      <span>
                        Check-in:{' '}
                        <strong className="font-semibold text-stone-900">
                          {formatIstTime(room.checkInTime)}
                        </strong>
                      </span>
                      <span>
                        Remaining:{' '}
                        <strong className="font-semibold text-stone-900">
                          {room.remainingRooms} of {room.totalRooms}
                        </strong>
                      </span>
                      <span>
                        Tariff:{' '}
                        <strong className="font-semibold text-stone-900">
                          ₹{room.pricePerNightInr.toLocaleString('en-IN')} / night
                        </strong>
                      </span>
                    </div>

                    {checkInClosed ? (
                      <p className="text-xs text-stone-600">
                        Booking is closed because the check-in time has already passed.
                      </p>
                    ) : soldOut ? (
                      <p className="text-xs text-maroon-800">
                        No rooms remain for this room type on the selected night.
                      </p>
                    ) : null}
                  </div>

                  <button
                    type="button"
                    disabled={disabled}
                    aria-pressed={isSelected}
                    onClick={() => onSelectRoom(room)}
                    className={`inline-flex shrink-0 items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-600 ${
                      isSelected
                        ? 'bg-maroon-800 text-white'
                        : 'bg-maroon-700 text-white hover:bg-maroon-800'
                    }`}
                  >
                    {disabled
                      ? checkInClosed
                        ? 'Check-in Passed'
                        : 'Fully Booked'
                      : isSelected
                        ? 'Selected'
                        : 'Select Room'}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
