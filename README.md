# TDB Guest House Room Booking Frontend

A React + TypeScript guest-house room booking web application for the Travancore Devaswom Board (TDB), built with Vite, Tailwind CSS, Vitest, and React Testing Library.

All backend operations are served by an in-memory mock API (`src/api/`) that simulates real-world latency (200–1500 ms) and configurable network failures (default 20%).

## Features

- **P1 – Room List & Booking Form:** Guest house and night selectors, availability status (Available / Fully Booked / Check-in Passed), client-side validation, loading/empty/error states with Retry, and immediate room count updates after booking.
- **P2 – Shareable Filters:** Guest house and night sync to URL query params (`?guestHouse=...&date=...`), survive refreshes, support browser Back/Forward navigation, copyable share link, and request sequence guard against stale out-of-order responses.
- **P3 – Safe Submit:** Synchronous `useRef` mutex against double-clicks, disabled busy state, retained form values on failure, and idempotency keys in `createBooking` so retries after a post-commit drop never duplicate a booking.
- **P4 – My Bookings & Cancellation:** Phone-number lookup, confirmation step, optimistic immediate cancellation with rollback on failure, non-cancellable past check-in bookings with visible reason, and IST (`Asia/Kolkata`) formatting everywhere.
- **P5 – Accessibility & Malayalam:** Keyboard-only booking flow, skip link, semantic labels on every form field, persistent `role="status"` live announcements and `role="alert"` errors, focus move to booking confirmation, and persisted English / Malayalam switch affecting labels, buttons, and IST date formatting.

## Tech Stack

- React 18 + TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`)
- React Router (`BrowserRouter`, `/`, `/my-bookings?phone=...`)
- Vite 5 (vendor chunking + `React.lazy` code splitting) + Tailwind CSS 3
- Vitest + React Testing Library + `@testing-library/user-event`
- Lightweight typed EN/ML i18n context (`src/i18n/`)

> Note: When deploying the production bundle to static hosting, configure a fallback rewrite from `/*` to `/index.html` so refreshing `/my-bookings` works directly.

## Getting Started

```bash
npm install
copy .env.example .env   # macOS/Linux: cp .env.example .env
npm run dev
```

The app runs on **`http://localhost:3000`** by default (controlled via `VITE_PORT` in `.env`).

### Environment Variables

All variables live in `.env` (git-ignored) with defaults documented in `.env.example`:

| Variable | Default | Description |
| --- | --- | --- |
| `VITE_PORT` | `3000` | Dev and preview server port |
| `VITE_MOCK_API_MIN_LATENCY_MS` | `200` | Minimum simulated API delay (ms) |
| `VITE_MOCK_API_MAX_LATENCY_MS` | `1500` | Maximum simulated API delay (ms) |
| `VITE_MOCK_API_FAILURE_RATE` | `0.2` | Simulated failure probability (`0`–`1`) |
| `VITE_DEMO_DEVOTEE_PHONE` | `9876543210` | Seeded phone for My Bookings demo data |
| `VITE_DEFAULT_LANGUAGE` | `en` | Initial language (`en` or `ml`) when not saved in `localStorage` |

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server |
| `npm run typecheck` | Run TypeScript type check (`tsc --noEmit`) |
| `npm run build` | Type-check and build production bundle |
| `npm test` | Run automated tests once via Vitest |
| `npm run test:watch` | Run tests in watch mode |

## Mock API & Demo Tips

- Data lives **in memory** inside `src/api/mockApi.ts` (seeded in `src/api/seed.ts`): refreshing resets bookings and remaining room counts, while URL filters and language preference persist.
- **Sample phone for My Bookings:** `9876543210` (includes 1 confirmed future booking `TDB-1001` and 1 past check-in booking `TDB-1002`).
- **Empty room state:** Select **Nilakkal Transit Lodge** and the final night in the dropdown.
- **Fully booked room types:** Select **Sannidhanam Pilgrim Rest House** + tomorrow (`AC Family Suite` has 0 remaining; `Non-AC Double` has 8 remaining).
- Expand **Mock Network Controls** in the footer to adjust simulated failure rate (default 20%), simulate a **post-commit dropped response** on the next booking, or reset demo data.

## Pull Requests

- P1 – Room List and Booking Form (`feature/p1-room-list`): _https://github.com/<your-username>/tdb-guesthouse-frontend/pull/1_
- P2 – Shareable Filters (`feature/p2-shareable-filters`): _https://github.com/<your-username>/tdb-guesthouse-frontend/pull/2_
- P3 – Safe Submit (`feature/p3-safe-submit`): _https://github.com/<your-username>/tdb-guesthouse-frontend/pull/3_
- P4 – My Bookings and Cancellation (`feature/p4-my-bookings`): _https://github.com/<your-username>/tdb-guesthouse-frontend/pull/4_
- P5 – Accessibility and Malayalam (`feature/p5-accessibility-malayalam`): _https://github.com/<your-username>/tdb-guesthouse-frontend/pull/5_
