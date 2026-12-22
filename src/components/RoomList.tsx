import type { RoomTypeAvailability } from '../api/types';
import { useI18n } from '../i18n/I18nContext';
import { RoomCard } from './RoomCard';
import { AlertBanner } from './ui/AlertBanner';

interface RoomListProps {
  rooms: RoomTypeAvailability[];
  selectedRoomId: string | null;
  loading: boolean;
  error: string | null;
  hasSelection: boolean;
  onSelectRoom: (room: RoomTypeAvailability) => void;
  onRoomIntent?: () => void;
  onRetry: () => void;
}

/** Shows room availability across loading, error, empty, and loaded states. */
export function RoomList({
  rooms,
  selectedRoomId,
  loading,
  error,
  hasSelection,
  onSelectRoom,
  onRoomIntent,
  onRetry,
}: RoomListProps) {
  const { t } = useI18n();

  if (!hasSelection) {
    return null;
  }

  return (
    <section aria-labelledby="room-list-heading" className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 id="room-list-heading" className="text-lg font-bold text-stone-900">
          {t.roomListHeading}
        </h2>
        {!loading && !error && rooms.length > 0 ? (
          <span className="shrink-0 whitespace-nowrap rounded-full bg-surface-200/80 px-2.5 py-0.5 text-xs font-semibold text-slate-800">
            {t.roomTypesCount(rooms.length)}
          </span>
        ) : null}
      </div>

      {loading ? (
        <div aria-busy="true" className="space-y-3">
          <p className="text-sm font-medium text-stone-700">{t.loadingRooms}</p>
          {[0, 1].map((idx) => (
            <div
              key={idx}
              aria-hidden="true"
              className="animate-pulse rounded-2xl border border-surface-200 bg-white p-5 motion-reduce:animate-none"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-2">
                  <div className="h-5 w-44 rounded bg-surface-200" />
                  <div className="h-4 w-72 max-w-full rounded bg-surface-100" />
                  <div className="h-1.5 w-48 rounded-full bg-surface-100" />
                </div>
                <div className="h-11 w-32 rounded-lg bg-surface-200" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <AlertBanner message={error} actionLabel={t.retry} onAction={onRetry} />
      ) : rooms.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center">
          <p className="text-sm font-semibold text-stone-800">{t.emptyRoomsTitle}</p>
          <p className="mt-1 text-xs text-stone-600">{t.emptyRoomsHint}</p>
        </div>
      ) : (
        <ul className="grid gap-3">
          {rooms.map((room) => (
            <RoomCard
              key={room.id}
              room={room}
              isSelected={room.id === selectedRoomId}
              onSelect={onSelectRoom}
              onIntent={onRoomIntent}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
