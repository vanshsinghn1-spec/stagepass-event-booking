# Test Execution & Coverage Report

Generated after final implementation and test-harness verification.

---

## Summary

| Suite | Runner | Test Files | Total Tests | Passed | Failed |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **Backend (Unit + Integration)** | Vitest v3.2.7 + Supertest | 6 | 42 | 42 | 0 |
| **Frontend (Component)** | Vitest v3.2.7 + React Testing Library | 3 | 5 | 5 | 0 |
| **Total** | | **9** | **47** | **47** | **0** |

---

## Backend Test Results (`cd backend && npm run test:coverage`)

- `tests/unit/AuthService.test.ts` — **5 passed** (registration, email normalization, duplicate email conflict, login, invalid credentials)
- `tests/unit/EventService.test.ts` — **12 passed** (unique event code, numeric validation, upcoming filter via `IClock`, multi-filter search, range validation, update code collision, delete booking guard, whole-number `addSeats`)
- `tests/unit/BookingService.test.ts` — **10 passed** (ticket count bounds, seat capacity checks, past-event rejection, price snapshot calculation, user isolation, owner-only cancellation, double-cancel prevention, post-start cancellation guard)
- `tests/integration/auth.integration.test.ts` — **5 passed** (real SQLite persistence, Zod validation, `409` conflict, JWT issuance)
- `tests/integration/events.integration.test.ts` — **6 passed** (JWT auth guard, Admin RBAC `403`, unique event code `409`, upcoming listing, `/search` filters, update/add-seats/delete)
- `tests/integration/bookings.integration.test.ts` — **4 passed** (end-to-end booking flow, invalid ticket & past-event rejection, parallel booking race-condition guard, cancellation & seat restoration)

### Backend Code Coverage (`v8`)

| Scope | % Stmts | % Branch | % Funcs | % Lines |
| :--- | :---: | :---: | :---: | :---: |
| **All files** | **91.82** | **87.38** | **97.89** | **91.82** |
| `src/services/` | 93.61 | 91.11 | 100.00 | 93.61 |
| `src/api/controllers/` | 97.40 | 95.83 | 100.00 | 97.40 |
| `src/api/routes/` | 100.00 | 100.00 | 100.00 | 100.00 |
| `src/api/validators/` | 100.00 | 100.00 | 100.00 | 100.00 |
| `src/domain/errors/` | 100.00 | 100.00 | 100.00 | 100.00 |
| `src/repositories/` | 86.80 | 76.00 | 96.00 | 86.80 |
| `src/security/` | 88.88 | 81.81 | 100.00 | 88.88 |

---

## Frontend Test Results (`cd frontend && npm test`)

- `src/__tests__/EventCard.test.tsx` — **3 passed** (ticket quantity selection + `onBook` invocation, disabled Book button when sold out, disabled Book button when event has started)
- `src/__tests__/MyBookingsPage.test.tsx` — **1 passed** (Cancel button rendered only for upcoming `CONFIRMED` bookings, cancel API invocation)
- `src/__tests__/SearchFilterBar.test.tsx` — **1 passed** (filter input updates, search submission, reset trigger)

---

## Build Verification

- Backend TypeScript compilation (`cd backend && npm run build`): **Passed (0 errors)**
- Frontend TypeScript + Vite production bundle (`cd frontend && npm run build`): **Passed (0 errors)**
