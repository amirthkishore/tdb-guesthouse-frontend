# TDB Guest House Room Booking Frontend

A React + TypeScript guest-house room booking web application for the Travancore Devaswom Board (TDB), built with Vite, Tailwind CSS, Vitest, and React Testing Library.

All backend operations are served by an in-memory mock API (`src/api/`) that simulates real-world latency (200–1500 ms) and configurable network failures (default 20%).

## Tech Stack

- React 18 + TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`)
- Vite 5 + Tailwind CSS 3
- Vitest + React Testing Library + `@testing-library/user-event`

## Getting Started

```bash
npm install
npm run dev
```

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server |
| `npm run typecheck` | Run TypeScript type check (`tsc --noEmit`) |
| `npm run build` | Type-check and build production bundle |
| `npm test` | Run automated tests once via Vitest |
| `npm run test:watch` | Run tests in watch mode |

## Mock API Behavior

- Located in `src/api/mockApi.ts` with seed data in `src/api/seed.ts` and types in `src/api/types.ts`.
- Data lives **in memory**: refreshing the page resets bookings and room counts (URL filters and language preference persist).
- Every call returns a Promise with random latency between **200 ms and 1500 ms** and fails at a configurable rate (default **20%**).

## Pull Requests

- P1 – Room List and Booking Form: _(link after opening PR #1)_
- P2 – Shareable Filters: _(link after opening PR #2)_
- P3 – Safe Submit: _(link after opening PR #3)_
- P4 – My Bookings and Cancellation: _(link after opening PR #4)_
- P5 – Accessibility and Malayalam: _(link after opening PR #5)_
