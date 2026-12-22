import { lazy, Suspense, useCallback, useState } from 'react';
import {
  BrowserRouter,
  Navigate,
  NavLink,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import type { Booking } from './api/types';
import { Header } from './components/Header';
import { LanguageSwitch } from './components/LanguageSwitch';
import { MockApiControl } from './components/MockApiControl';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { PageLoader } from './components/ui/PageLoader';
import { useGuestHouseAvailability } from './hooks/useGuestHouseAvailability';
import { useUrlFilters } from './hooks/useUrlFilters';
import { I18nProvider, useI18n } from './i18n/I18nContext';
import { RoomAvailabilityPage } from './pages/RoomAvailabilityPage';
import { formatIstDate, formatIstTime } from './utils/datetime';

// Route-level code splitting keeps the initial `/` bundle fast to load.
const LazyMyBookingsPage = lazy(() => import('./pages/MyBookingsPage'));

function AppShell() {
  const { t, dateLocale } = useI18n();
  const location = useLocation();
  const isHomeRoute = location.pathname === '/';
  const [lastBooking, setLastBooking] = useState<Booking | null>(null);
  const [sessionBookingIds, setSessionBookingIds] = useState<Set<string>>(
    () => new Set()
  );
  const [statusAnnouncement, setStatusAnnouncement] = useState('');

  const {
    guestHouseId: urlGuestHouseId,
    date: urlDate,
    setFilters,
  } = useUrlFilters();

  const handleNormalizeFilters = useCallback(
    (next: { guestHouseId: string; date: string }) => {
      setFilters(next, { replace: true });
    },
    [setFilters]
  );

  const availability = useGuestHouseAvailability({
    urlGuestHouseId,
    urlDate,
    syncUrlFilters: isHomeRoute,
    onNormalizeFilters: handleNormalizeFilters,
  });
  const { adjustRemainingRooms, resetAll } = availability;

  const handleBookingSuccess = useCallback(
    (booking: Booking) => {
      setLastBooking(booking);
      setSessionBookingIds((prev) => new Set(prev).add(booking.id));
      adjustRemainingRooms(booking.roomTypeId, -booking.rooms);
      setStatusAnnouncement(
        `${t.bookingConfirmedTitle(booking.id)}. ${t.bookingConfirmedDetail(
          booking.rooms,
          booking.guestHouseName,
          booking.roomType,
          formatIstDate(booking.date, dateLocale),
          formatIstTime(booking.checkInTime, dateLocale)
        )}`
      );
    },
    [adjustRemainingRooms, dateLocale, t]
  );

  const handleBookingCancelled = useCallback(
    (booking: Booking) => {
      setSessionBookingIds((prev) => {
        if (!prev.has(booking.id)) return prev;
        const next = new Set(prev);
        next.delete(booking.id);
        return next;
      });
      adjustRemainingRooms(booking.roomTypeId, booking.rooms);
      setStatusAnnouncement(t.cancelSuccessAnnouncement(booking.id));
    },
    [adjustRemainingRooms, t]
  );

  const handleResetData = useCallback(() => {
    setLastBooking(null);
    setSessionBookingIds(new Set());
    setStatusAnnouncement('');
    const next = resetAll();
    if (isHomeRoute) {
      setFilters(
        { guestHouseId: next.guestHouseId || undefined, date: next.date },
        { replace: true }
      );
    }
  }, [isHomeRoute, resetAll, setFilters]);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
      isActive
        ? 'bg-brand-700 text-white shadow-sm'
        : 'border border-surface-200 bg-white text-slate-800 hover:bg-surface-100'
    }`;

  return (
    <div className="min-h-screen bg-surface-50">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-brand-700 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        {t.skipToContent}
      </a>

      {/* Persistent polite live region so screen readers announce outcomes immediately. */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {statusAnnouncement}
      </div>

      <Header>
        <LanguageSwitch />
      </Header>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-5xl space-y-6 px-4 py-6"
      >
        <nav
          aria-label={t.primaryNavLabel}
          className="flex flex-wrap gap-2 border-b border-surface-200 pb-3"
        >
          <NavLink to="/" end className={navLinkClass}>
            {t.navRoomAvailability}
          </NavLink>
          <NavLink to="/my-bookings" className={navLinkClass}>
            <span>{t.navMyBookings}</span>
            {sessionBookingIds.size > 0 ? (
              <span className="inline-flex min-w-[20px] items-center justify-center rounded-full bg-amber-100 px-1.5 py-0.5 text-xs font-bold tabular-nums text-brand-900">
                {sessionBookingIds.size}
              </span>
            ) : null}
          </NavLink>
        </nav>

        <ErrorBoundary>
          <Routes>
            <Route
              path="/"
              element={
                <RoomAvailabilityPage
                  nightDates={availability.nightDates}
                  guestHouses={availability.guestHouses}
                  selectedGuestHouseId={availability.selectedGuestHouseId}
                  selectedDate={availability.selectedDate}
                  selectedGuestHouse={availability.selectedGuestHouse}
                  loadingGuestHouses={availability.loadingGuestHouses}
                  guestHouseError={availability.guestHouseError}
                  rooms={availability.rooms}
                  loadingRooms={availability.loadingRooms}
                  roomsError={availability.roomsError}
                  lastBooking={lastBooking}
                  onClearLastBooking={() => setLastBooking(null)}
                  onSelectGuestHouse={(id) => {
                    setLastBooking(null);
                    setFilters({ guestHouseId: id, date: availability.selectedDate });
                  }}
                  onSelectDate={(date) => {
                    setLastBooking(null);
                    setFilters({ guestHouseId: availability.selectedGuestHouseId, date });
                  }}
                  onRetryGuestHouses={() => void availability.reloadGuestHouses()}
                  onRetryRooms={() =>
                    void availability.reloadRooms(
                      availability.selectedGuestHouseId,
                      availability.selectedDate
                    )
                  }
                  onBookingSuccess={handleBookingSuccess}
                />
              }
            />
            <Route
              path="/my-bookings"
              element={
                <Suspense fallback={<PageLoader message={t.loadingPage} />}>
                  <LazyMyBookingsPage onBookingCancelled={handleBookingCancelled} />
                </Suspense>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </ErrorBoundary>
      </main>

      <MockApiControl onResetData={handleResetData} />
    </div>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppShell />
      </BrowserRouter>
    </I18nProvider>
  );
}
