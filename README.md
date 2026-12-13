# StagePass — Event Ticket Booking System

A full-stack **Event Ticket Booking System** built with **Test-Driven Development (TDD)**, **Clean Architecture**, and **SOLID principles** for the Incubyte TDD Kata.

---

## Architecture & Engineering Highlights

### Backend (`backend/`)
- **Runtime & Framework**: Node.js, TypeScript, Express 5, Zod
- **Persistence**: File-based **SQLite** via **Prisma** (`prisma/dev.db`) — persistent relational storage with transactional integrity
- **Authentication & RBAC**: Password hashing with `bcryptjs` and stateless JWT authentication (`USER` and `ADMIN` roles)
- **Clean Architecture & SOLID**:
  - `src/domain/`: Pure domain entities (`User`, `Event`, `Booking`), typed `DomainError` hierarchy, and port interfaces (`IUserRepository`, `IEventRepository`, `IBookingRepository`, `IPasswordHasher`, `ITokenService`, `IClock`).
  - `src/services/`: Business use-cases (`AuthService`, `EventService`, `BookingService`) depending strictly on domain ports (Dependency Inversion Principle). Injecting `IClock` keeps time-based rules deterministic in tests.
  - `src/repositories/`: Prisma adapters with shared `mappers.ts` and atomic `$transaction` + conditional `updateMany` guards to prevent seat overselling and double-cancellation refunds under concurrency.
  - `src/api/`: Thin Express controllers, Zod request validators, JWT/Admin middleware, and centralized error mapping.

### Frontend (`frontend/`)
- **Stack**: React 19, TypeScript, Vite, Tailwind CSS v4, React Router, Lucide Icons
- **Features**:
  - Sign In / Create Account forms with JWT persistence and seeded Admin demo helper
  - Upcoming Events dashboard with multi-criteria Search & Filter bar (name, venue, category, date range, price range)
  - Per-event ticket quantity selector and **Book** button automatically disabled when sold out or already started
  - **My Bookings** view displaying confirmed/cancelled status, booking totals, timestamps, and conditional **Cancel** button (hidden after event start or cancellation)
  - **Admin Studio** for creating, editing, deleting events, and adding seats

---

## Local Setup & Run Instructions

### Prerequisites
- **Node.js** >= 20 (tested on `v24.18.0`)
- **npm** >= 10

### 1. Backend Setup
```bash
cd backend
npm install
cp .env.example .env   # On Windows PowerShell: Copy-Item .env.example .env
npx prisma generate
npx prisma migrate dev
npm run prisma:seed
npm run dev
```
The backend API runs at `http://localhost:4000` (health check: `GET /api/health`).

> **Seeded Admin Account**:
> - Email: `admin@eventhub.local`
> - Password: `AdminPassword123!`

### 2. Frontend Setup
Open a second terminal at the repository root:
```bash
cd frontend
npm install
npm run dev
```
The React SPA runs at `http://localhost:5173` and proxies `/api/*` requests to `http://localhost:4000`.

---

## Running Tests

### Backend Unit & Integration Tests (with Coverage)
```bash
cd backend
npm test
npm run test:coverage
```
Integration tests run against an isolated file-based SQLite test database (`backend/prisma/test.db`).

### Frontend Component Tests
```bash
cd frontend
npm test
```

See [TEST_REPORT.md](./TEST_REPORT.md) for the full test execution and coverage summary.

---

## API Overview

| Method & Endpoint | Access | Description |
| :--- | :--- | :--- |
| `POST /api/auth/register` | Public | Register a new `USER` account |
| `POST /api/auth/login` | Public | Authenticate and receive JWT |
| `GET /api/events` | Authenticated | List all upcoming events |
| `GET /api/events/search` | Authenticated | Search by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice` |
| `POST /api/events` | Admin | Create a new event (enforces unique `eventCode`) |
| `PUT /api/events/:id` | Admin | Update event details |
| `DELETE /api/events/:id` | Admin | Delete an event (rejected if confirmed bookings exist) |
| `POST /api/events/:id/add-seats` | Admin | Add seats (`{ "seats": 50 }`) |
| `POST /api/events/:id/book` | Authenticated | Book whole-number tickets (`{ "tickets": 2 }`) |
| `GET /api/bookings/me` | Authenticated | List logged-in user's bookings |
| `POST /api/bookings/:id/cancel` | Owner | Cancel booking before event start & restore seats |

---

## Screenshots

### Sign In & Registration
![StagePass Login](docs/screenshots/login.png)

### Upcoming Events Dashboard & Search Filters
![StagePass Upcoming Events Dashboard](docs/screenshots/dashboard.png)

### My Bookings & Ticket Cancellation
![StagePass My Bookings](docs/screenshots/my-bookings.png)

### Admin Studio
![StagePass Admin Studio](docs/screenshots/admin-studio.png)

---

## My AI Usage

### AI Tools Used
- **Google Antigravity (Gemini)**: Used inside the IDE workspace for architecture planning, test-first scaffolding, implementation, and debugging.

### How I Used AI
1. **Architecture & Port Design**: Used Antigravity to plan Clean Architecture boundaries (`IClock`, repository ports, typed `DomainError` subclasses) before writing production code.
2. **TDD Red-Green-Refactor Cycles**: Prompted the assistant to draft failing unit and Supertest integration specs first (`Red`), confirm test failures, implement minimal passing code (`Green`), and extract shared mappers (`Refactor`) across separate commits.
3. **Concurrency & Edge-Case Verification**: Collaborated with the assistant to design a parallel booking race-condition test (`Promise.all`) backed by conditional atomic SQLite updates inside Prisma transactions.
4. **Frontend UI & Bug Discovery**: Used AI to build the Tailwind UI and React Testing Library specs—where writing the `EventCard` test uncovered a controlled numeric input bug when clearing the ticket count field.

### Reflection on Impact
AI significantly accelerated boilerplate creation (Prisma repositories, Zod schemas, Tailwind layouts) while allowing me to stay focused on domain invariants, transaction safety, and strict Red-Green-Refactor discipline. Reviewing every generated test and verifying failures before writing implementation code ensured the AI acted as a disciplined pair programmer rather than bypassing engineering rigor.

Raw, unedited AI session transcripts are stored in the [`prompts/`](./prompts) directory.
