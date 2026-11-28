# Barberly — Daily Booking & Live Virtual Queue Platform

Barberly is a full-stack **Daily Booking + Live Virtual Queue** platform for barbershops, built as a **Modular Monolith** with **Express.js, TypeScript, MongoDB (Mongoose ACID transactions), React 19, Vite, Tailwind CSS v4, Server-Sent Events (SSE), and Capacitor (Android)**.

Instead of rigid time-slot scheduling, clients pick a **barber, date, and service**, receive an immediate confirmed booking with an atomic **queue ticket number**, and track their live queue position via real-time SSE updates while barbers run their daily chair queue from the **Barber Back-Office**.

---

## Table of Contents

1. [Core Business Logic](#1-core-business-logic)
2. [Architecture & Design Patterns](#2-architecture--design-patterns)
3. [Role-Based Access Control (RBAC)](#3-role-based-access-control-rbac)
4. [Frontend Views & Components](#4-frontend-views--components)
5. [Database Architecture & Mongoose Models](#5-database-architecture--mongoose-models)
6. [Backend API & Routes Reference](#6-backend-api--routes-reference)
7. [Plugins, Middleware, Workers & Mobile Runtime](#7-plugins-middleware-workers--mobile-runtime)
8. [Environment Variables & Scripts](#8-environment-variables--scripts)
9. [Automated Testing](#9-automated-testing)
10. [Remaining TODOs & Production Checklist](#10-remaining-todos--production-checklist)

---

## 1. Core Business Logic

- **No Time Slots — Daily Capacity Model**:
  - Clients choose a **Barber**, an available **Date**, and a **Service**.
  - Bookings are **confirmed immediately** (no manual approval step) if the barber works that day, no date override closes the day, and daily `activeBookingsCount < maxClientsPerDay`.
  - Simultaneous booking requests are serialized atomically inside MongoDB transactions (`QueueSession`) so capacity can never be oversold and queue ticket numbers (`#1, #2, ...`) are contiguous and unique per barber per day.
- **Separate Booking, Check-In, Queue, and Notification States**:
  - `bookingStatus`: `confirmed | completed | cancelled | no_show`
  - `checkInStatus`: `not_checked_in | checked_in`
  - `queueStatus`: `waiting | notified | in_service | completed | skipped | cancelled`
- **Explicit Manual Barber Notification**:
  - Clients are **never** auto-notified simply because their queue rank changes.
  - Barbers click the green **Notify** button (or **Notify Next**) in the Barber Back-Office to trigger a notification, record `notifiedAt` + delivery status, prevent duplicate triggers (`409 Conflict` / idempotency), and push `"It's almost your turn! Please head to the barbershop."` in real time to the client.
- **Configurable Domain Queue Policies**:
  - `hybrid` *(default)*: Checked-in clients are prioritized ahead of not-yet-arrived clients, ordered by ticket number within each tier.
  - `fifo`: Strict booking ticket order regardless of check-in status.
  - `checked_in_first`: Prioritizes arrived clients by exact `checkedInAt` timestamp, followed by waiting bookings in ticket order.

---

## 2. Architecture & Design Patterns

### High-Level Modular Monolith Layout

```text
├── server.ts                         # Express + Vite dev/prod bootstrap (binds port 3000 first, awaits DB readiness)
├── src/
│   ├── App.tsx                       # Role-aware screen router & frame shell
│   ├── context/AppContext.tsx        # Central client/barber state, API orchestration & SSE synchronization
│   ├── services/apiClient.ts         # Typed HTTP client, JWT refresh rotation, SSE consumer
│   ├── components/                   # Screens, BottomNav, Modals, DeviceFrame
│   └── server/
│       ├── app.ts                    # Pure Express API factory (used by server.ts & Supertest)
│       ├── index.ts                  # API router mounting + Swagger UI (/api/docs) + /api/health
│       ├── core/                     # Env config, DB connection, migrations/seed, UnitOfWork, errors, middleware, OpenAPI
│       ├── infrastructure/           # Domain EventBus, SSE Broker, Transactional Outbox + Relay, Notification Adapters
│       └── modules/                  # auth, users, barbers, services, appointments, queue, notifications, admin
└── android/                          # Capacitor Android native wrapper
```

### Applied Design Patterns

| Pattern | Location | Purpose |
| :--- | :--- | :--- |
| **Modular Monolith & Clean Layering** | `src/server/modules/*` | Clear separation of routes (presentation), services (application), strategies/state machines (domain), and repos/models (infrastructure). |
| **Repository Pattern** | `*.repo.ts` | Isolates Mongoose queries and atomic `findOneAndUpdate` mutations from business services. |
| **Service Layer Pattern** | `*.service.ts` | Centralizes use-cases, RBAC checks, transaction boundaries, outbox enqueuing, and audit logging. |
| **Unit of Work** | `src/server/core/database/unitOfWork.ts` | Wraps multi-collection updates (`Appointment` + `QueueSession` + `Notification` + `OutboxEvent` + `AuditLog`) in MongoDB ACID transactions. |
| **State Machine Pattern** | `src/server/modules/appointments/appointment.stateMachine.ts` | Enforces valid booking and queue state transitions and prevents illegal skips/replays. |
| **Strategy Pattern** | `src/server/modules/queue/queuePolicy.strategy.ts` | Isolates queue ordering (`hybrid`, `fifo`, `checked_in_first`) in the domain layer. |
| **Transactional Outbox** | `src/server/infrastructure/outbox/*` | Persists domain events in the same DB transaction as business state changes; `outboxRelay.ts` polls/triggers delivery to `eventBus` and SSE clients with retry handling. |
| **Factory + Adapter Pattern** | `src/server/infrastructure/notifications/notificationProviders.ts` | `NotificationProviderFactory` resolves `InAppNotificationAdapter`, `WebPushNotificationAdapter`, and `FcmNotificationAdapter`. |
| **Idempotency Pattern** | `Idempotency-Key` header + unique sparse index on `Appointment` | Safely replays duplicate booking requests (`200` with existing appointment) and blocks duplicate manual notifications. |
| **DTO Pattern** | `*.dto.ts` | Decouples HTTP JSON responses from internal Mongoose document schemas. |

---

## 3. Role-Based Access Control (RBAC)

| Role | Default Seed Account | Allowed Capabilities | Explicitly Blocked (`403` / UI Guarded) |
| :--- | :--- | :--- | :--- |
| **`client`** | `atoutassem@gmail.com` / `Barberly2026!` | Browse barbers & daily availability, create/cancel own bookings, self check-in, view live queue & notifications, manage own profile. | Accessing Barber Back-Office, Admin Portal, or another client's tickets. |
| **`barber`** | `yassine@barberly.app` / `Barber2026!` (also `omar@`, `rami@`) | Lands **directly in Barber Back-Office** (`AdminScreen`). Manage own chair's queue (`check-in`, `notify`, `notify-next`, `start`, `complete`, `skip`, `cancel`, safeguarded `reset`), edit own working days, capacity limits, date overrides, services, and queue policy. | Booking client appointments (`POST /api/appointments` returns `403`), accessing client booking views (`Home`, `Appointments`, `BottomNav`), managing another barber's chair, or accessing `/api/admin/*`. |
| **`admin`** | `admin@barberly.app` / `Admin2026!` | Lands **directly in Admin Portal** (`AdminSessionsView`). **Strictly scoped** to creating/activating Barbers (`POST /api/admin/barbers`, `PATCH /api/admin/barbers/:id/status`), creating/editing/deleting **Barber Shops** with Algeria Wilaya (01–69) & Baladia locations that group and count barbers (`/api/admin/shops`), and reading audit logs. | Accessing barber chair queues or queue actions, modifying barber schedules/capacities, or booking/managing client appointments. |

---

## 4. Frontend Views & Components

### Screens (`src/components/screens/`)

| View | File | Access | Purpose |
| :--- | :--- | :--- | :--- |
| **Splash** | `SplashScreen.tsx` | Public / Entry | Animated barber pole loading splash; routes unauthenticated users to `AuthScreen` and authenticated users to `Home` (`client`) or `AdminScreen` (`barber`/`admin`). |
| **Auth** | `AuthScreen.tsx` | Guest | Login & Registration forms, quick-fill seeded account helpers (`Client`, `Barber`, `Admin`), and OTP verification UI (currently bypassed during registration while `ENABLE_REGISTRATION_OTP=false`). |
| **Home (Client Booking)** | `HomeScreen.tsx` | `client` only | Algeria **69 Wilayas + Baladia** location filter, **Barber Shop** selector, shop-scoped daily capacity picker (`SelectDayPicker`), barbers inside the selected shop, Haircut visual cards (`All`/`Saved` favorites, star ratings & review counts, photos) linking to `HaircutDetailsScreen`. |
| **Haircut Details** | `HaircutDetailsScreen.tsx` | `client` only | Dedicated haircut detail & checkout screen showing full haircut photo, description/details, rating, selected appointment day (with inline change-day picker), selectable barber-configured product supplements (e.g., Protein, Keratin) filtered by `service.productIds`, total price bar, and Confirmation Alert modal. |
| **Confirmation** | `ConfirmationScreen.tsx` | `client` only | Displays newly confirmed daily booking, issued queue ticket number, haircut + product supplement breakdown with `totalPrice`, and CTA to enter the Live Queue. |
| **Appointments** | `AppointmentsScreen.tsx` | `client` only | Lists upcoming and historical bookings (`bookingStatus`, `queueStatus`, `checkInStatus`), product supplement badges, check-in action, cancel action, and jump-to-live-queue. |
| **Live Queue** | `QueueScreen.tsx` | `client` only | Real-time client queue tracker updated via SSE: barber info, queue ticket `#`, `X people ahead of you`, check-in toggle, manual `"It's almost your turn!"` alert banner, and in-chair / completed states. |
| **Barber Back-Office** | `AdminScreen.tsx` | `barber` only | 6 tabs: **Queue** (daily customer list, green **Notify** buttons, **Notify Next**, Check-In, Start Service, Complete, Skip, Cancel, Safeguarded Reset), **Haircuts** (`BarberHaircutsTab.tsx` CRUD + client-side Canvas image optimization), **Products** (`BarberProductsTab.tsx` CRUD strictly scoped to `barber:id`), **Schedule** (working days/hours), **Limits** (daily capacity & auto-close), and **Policy** (`hybrid` / `fifo` / `checked_in_first`). |
| **Admin Portal** | `AdminSessionsView.tsx` | `admin` only | 2 tabs: **Barber Shops** (create/edit/delete Barber Shops with Algeria Wilaya 01–69 & Baladia selectors, live `barberCount` badges, and assigned barbers) and **Barbers** (create new barber + chair + default service + optional Barber Shop, toggle active/inactive). |
| **Profile** | `ProfileScreen.tsx` | All authenticated | Account Settings modal (photo upload/presets, name, password change), Help/About modals, role badge, portal shortcut (`Admin Portal` or `Barber Back-Office`), and Logout. |

### Shared UI & Navigation (`src/components/`)

- `navigation/BottomNav.tsx`: Client-only floating navigation bar (`Home`, `Appointments`, `Profile`). Hidden for `barber` and `admin`.
- `common/DeviceFrame.tsx`: Responsive mobile viewport preview frame with desktop/phone toggle.
- `common/SelectDayPicker.tsx`: Calendar day selector showing per-day capacity status (`Available`, `Full`, `Off Day`).
- `common/LockScreenNotification.tsx`: Simulated mobile lock-screen notification overlay triggered live by SSE `ClientNotified` and `ServiceStarted` events.
- `common/BarberInfoModal.tsx`: Barber bio, chair number, specialties, and ratings sheet.
- `common/AdminPortalModal.tsx`: Barber-only role confirmation overlay.

---

## 5. Database Architecture & Mongoose Models

All schemas enforce `strict: true` and Mongoose `timestamps: true` where applicable (`src/server/core/database/migrations.ts` syncs all indexes and seeds initial data idempotently).

| Model | File | Key Fields & Purpose | Key Indexes |
| :--- | :--- | :--- | :--- |
| **`User`** | `modules/users/user.model.ts` | `name`, `email`, `phone`, `passwordHash` (Argon2id), `role` (`client\|barber\|admin`), `avatarUrl`, `isEmailVerified`, `pushSubscriptions[]`. | Unique index on `email`. |
| **`Barber`** | `modules/barbers/barber.model.ts` | `userId`, `slug`, `name`, `roleTitle`, `chairNumber`, `rating`, `specialties`, `workingDays[]`, `capacityConfig` (`maxClientsPerDay`, `autoCloseWhenFull`, `allowWalkIns`, `queuePolicy`, `noShowGraceMinutes`), `dateOverrides[]`, `isActive`. | Unique indexes on `userId`, `slug`, and `chairNumber`. |
| **`Service`** | `modules/services/service.model.ts` | `barberId`, `name`, `description`, `details`, `imageUrl` (Canvas-optimized WebP/JPEG data URL or HTTPS), `durationMinutes`, `price`, `rating`, `reviewsCount`, `productIds[]` (ref `Product`), `isActive`, `sortOrder`. | Compound `{ barberId, name }` unique; `{ barberId, isActive }`. |
| **`Product`** | `modules/products/product.model.ts` | `barberId` (indexed), `name`, `description`, `price`, `imageUrl`, `isActive`, `sortOrder`. Strictly scoped per barber (`barber:id`) for haircut supplements. | Compound `{ barberId, name }` unique; `{ barberId, isActive }`. |
| **`Appointment`** | `modules/appointments/appointment.model.ts` | `barberId`, `clientId`, `dateKey` (`YYYY-MM-DD`), `queueNumber`, `serviceId`, `serviceSnapshot`, `productSupplements[]`, `totalPrice`, `bookingStatus`, `checkInStatus`, `queueStatus`, lifecycle timestamps, `idempotencyKey`. | Unique `{ barberId, dateKey, queueNumber }`; sparse unique `{ clientId, idempotencyKey }`; query indexes on `{ clientId, createdAt }`, `{ barberId, dateKey, bookingStatus }`. |
| **`QueueSession`** | `modules/queue/queueSession.model.ts` | One per barber/day: `barberId`, `dateKey`, `lastIssuedTicket`, `activeBookingsCount`, `currentServing`, `status` (`open\|closed`), `entries[]`, `version` (optimistic locking). | Unique `{ barberId, dateKey }`. |
| **`OtpCode`** | `modules/auth/otp.model.ts` | `email`, `codeHash` (HMAC-SHA256), `purpose`, `attempts`, `maxAttempts`, `expiresAt`, `consumedAt`. | MongoDB TTL index on `expiresAt` (`expireAfterSeconds: 0`); `{ email, purpose, createdAt }`. |
| **`RefreshToken`** | `modules/auth/refreshToken.model.ts` | `userId`, `tokenHash` (SHA-256), `familyId`, `parentTokenHash`, `replacedByTokenHash`, `revokedAt`, `expiresAt` (supports rotation & reuse detection). | Unique `tokenHash`; TTL index on `expiresAt`; `{ userId, familyId }`. |
| **`Notification`** | `modules/notifications/notification.model.ts` | `recipientId`, `appointmentId`, `type`, `channel` (`in_app\|web_push\|fcm`), `title`, `message`, `deliveryStatus`, `idempotencyKey`, `sentAt`, `readAt`. | Sparse unique `{ appointmentId, type, idempotencyKey }`; `{ recipientId, createdAt }`. |
| **`BarberGroup`** | `modules/admin/barberGroup.model.ts` | `name`, `description`, `wilayaCode` (`01`–`69`), `wilayaName`, `baladia`, `barberIds[]` (ref `Barber`), `isActive`, `createdBy`. Represents a **Barber Shop** with Algeria location & assigned barbers. | Unique index on `name`; indexes on `isActive`, `{ wilayaCode, baladia }`. |
| **`AuditLog`** | `modules/admin/auditLog.model.ts` | `actorId`, `actorRole`, `action`, `entityType`, `entityId`, `before`, `after`, `metadata`. | `{ entityType, entityId, createdAt }`; `{ actorId, createdAt }`. |
| **`OutboxEvent`** | `infrastructure/outbox/outboxEvent.model.ts` | `eventType`, `aggregateType`, `aggregateId`, `payload`, `status` (`pending\|processing\|published\|failed`), `attempts`, `nextRetryAt`, `publishedAt`. | `{ status, nextRetryAt, createdAt }`. |
| **`Migration`** | `core/database/migrations.ts` | `version`, `description`, `appliedAt` tracking applied seed/index migrations. | Unique index on `version`. |

---

## 6. Backend API & Routes Reference

Base prefix: `/api` — Interactive Swagger UI at **`GET /api/docs`** and OpenAPI 3.0 JSON at **`GET /api/docs.json`**.

### System & Real-Time
| Method & Path | Auth | Description |
| :--- | :--- | :--- |
| `GET /api/health` | Public | Server & MongoDB readiness (`status`, `database.connected`, `database.mode`). |
| `GET /api/docs` / `/api/docs.json` | Public | Swagger UI and OpenAPI 3.0.3 specification. |
| `GET /api/events/stream` | Bearer JWT | Authenticated **SSE stream** (`text/event-stream`) delivering `BookingCreated`, `BookingCancelled`, `ClientCheckedIn`, `ClientNotified`, `ServiceStarted`, `ServiceCompleted`, `ClientSkipped`, `QueueReset` with `Last-Event-ID` replay support. |

### Auth (`/api/auth`)
| Method & Path | Auth | Description |
| :--- | :--- | :--- |
| `POST /api/auth/register` | Public (rate-limited) | Register `client` account (hashes password with Argon2id; issues immediate tokens when `ENABLE_REGISTRATION_OTP=false`, or 4-digit HMAC OTP when enabled). |
| `POST /api/auth/verify-otp` | Public (OTP-limited) | Verify 4-digit registration OTP and issue JWT + HttpOnly refresh cookie. |
| `POST /api/auth/resend-otp` | Public (OTP-limited) | Reissue verification OTP code. |
| `POST /api/auth/login` | Public (rate-limited) | Email & password login issuing access JWT + refresh token family. |
| `POST /api/auth/refresh` | Cookie / Body | Rotate refresh token; revokes entire token family if reuse is detected. |
| `POST /api/auth/logout` | Cookie / Body | Revoke active refresh token family & clear cookie. |
| `GET /api/auth/me` | Bearer JWT | Return current authenticated user DTO. |

### Users (`/api/users`)
| Method & Path | Auth | Description |
| :--- | :--- | :--- |
| `GET /api/users/me` | Bearer JWT | Fetch user profile. |
| `PATCH /api/users/me` | Bearer JWT | Update `name`, `phone`, or `avatarImage` (data URL or preset URL). |
| `POST /api/users/me/password` | Bearer JWT | Verify current Argon2id password and update password. |
| `POST /api/users/me/push-subscription` | Bearer JWT | Register browser Web Push `PushSubscription` (`endpoint`, `keys.p256dh`, `keys.auth`). |

### Barber Shops (`/api/shops`)
| Method & Path | Auth | Description |
| :--- | :--- | :--- |
| `GET /api/shops` | Public | List active Barber Shops filterable by `?wilayaCode=&baladia=` across Algeria's 69 wilayas, with populated barbers, haircuts, and barber-scoped products. |
| `GET /api/shops/:shopId/availability` | Public | Compute aggregated daily capacity availability across all active barbers in the selected Barber Shop (`?from=YYYY-MM-DD&days=35`), returning `availableBarberIds` per day. |

### Barbers & Chair Back-Office (`/api/barbers`)
| Method & Path | Auth | Description |
| :--- | :--- | :--- |
| `GET /api/barbers` | Public | List active barbers with haircuts, barber-scoped products, working days, and capacity configs. |
| `GET /api/barbers/:barberId` | Public | Get barber details by ID or slug. |
| `GET /api/barbers/:barberId/availability` | Public | Compute daily capacity availability window (`?from=YYYY-MM-DD&days=30`). |
| `GET /api/barbers/:barberId/services` | Public | List haircuts for a barber. |
| `GET /api/barbers/:barberId/products` | Public | List product supplements scoped to `barberId`. |
| `GET /api/barbers/me/profile` | `barber` | Resolve logged-in barber's chair profile. |
| `POST /api/barbers/:barberId/services` | `barber` (owner) | Create a haircut (`name`, `description`, `details`, optimized `imageUrl`, `durationMinutes`, `price`, optional `productIds`) on own chair. |
| `PATCH /api/barbers/:barberId/services/:serviceId` | `barber` (owner) | Update haircut metadata, optimized photo, duration, price, or linked `productIds`. |
| `DELETE /api/barbers/:barberId/services/:serviceId` | `barber` (owner) | Delete a haircut from own chair. |
| `POST /api/barbers/:barberId/products` | `barber` (owner) | Create a product supplement (`name`, `description`, `price`, optimized `imageUrl`) scoped to `barberId`. |
| `PATCH /api/barbers/:barberId/products/:productId` | `barber` (owner) | Update a product owned by `barberId`. |
| `DELETE /api/barbers/:barberId/products/:productId` | `barber` (owner) | Delete a product owned by `barberId`. |
| `PATCH /api/barbers/:barberId/working-days` | `barber` (owner) | Update 7-day working schedule & hours. |
| `PATCH /api/barbers/:barberId/capacity` | `barber` (owner) | Update `maxClientsPerDay`, `autoCloseWhenFull`, `allowWalkIns`, `queuePolicy`, `noShowGraceMinutes`. |
| `PUT /api/barbers/:barberId/date-overrides` | `barber` (owner) | Set holiday closures or single-day capacity overrides. |
| `GET /api/barbers/:barberId/appointments` | `barber` (owner) | Filterable/paginated daily appointments list. |
| `GET /api/barbers/:barberId/queue` | `barber` (owner) | Full daily customer queue (`QueueSession` + customer details + eligibility flags). |
| `POST /api/barbers/:barberId/queue/notify-next` | `barber` (owner) | Manually notify next eligible waiting client according to active queue policy. |
| `POST /api/barbers/:barberId/queue/reset` | `barber` (owner) | Safeguarded daily queue reset (`confirmReset: true`, optional `force: true`). |

### Appointments (`/api/appointments`)
| Method & Path | Auth | Description |
| :--- | :--- | :--- |
| `POST /api/appointments` | `client` only | Atomically reserve daily capacity, allocate queue number, preserve `serviceSnapshot`, and confirm booking (`Idempotency-Key` supported). Returns `403` for `barber` and `admin`. |
| `GET /api/appointments/me` | Authenticated | List authenticated client's appointments (returns empty list for non-clients). |
| `GET /api/appointments/:id` | Owner `client` / chair `barber` | Fetch appointment details. |
| `POST /api/appointments/:id/cancel` | Owner `client` / chair `barber` | Cancel booking atomically, decrement active count, and update `QueueSession`. |

### Live Queue (`/api/queue`)
| Method & Path | Auth | Description |
| :--- | :--- | :--- |
| `GET /api/queue/:appointmentId` | Owner `client` / chair `barber` | Live queue position, `peopleAhead`, `currentServing`, `isNotified`, `isCheckedIn`, and status banner. |
| `POST /api/queue/:appointmentId/check-in` | Owner `client` / chair `barber` | Mark client as `checked_in` (arrived). |
| `POST /api/queue/:appointmentId/notify` | `barber` (chair owner) | Explicit manual trigger to notify a waiting client (`409` on duplicate trigger). |
| `POST /api/queue/:appointmentId/start` | `barber` (chair owner) | Start serving client in chair (enforces single active `in_service` client per chair). |
| `POST /api/queue/:appointmentId/complete` | `barber` (chair owner) | Complete active service and advance queue. |
| `POST /api/queue/:appointmentId/skip` | `barber` (chair owner) | Skip no-show client and advance queue. |

### Notifications (`/api/notifications`)
| Method & Path | Auth | Description |
| :--- | :--- | :--- |
| `GET /api/notifications/vapid-public-key` | Public | Returns `{ enabled, publicKey }` for browser Web Push subscription. |
| `GET /api/notifications/me` | Bearer JWT | List persisted in-app notifications for the user. |
| `POST /api/notifications/:id/read` | Bearer JWT | Mark notification as read. |

### Admin Portal (`/api/admin` — `admin` role only)
| Method & Path | Auth | Description |
| :--- | :--- | :--- |
| `GET /api/admin/barbers` | `admin` | List all barbers, chair numbers, capacities, and assigned groups. |
| `POST /api/admin/barbers` | `admin` | Transactionally create `User(role: 'barber')`, `Barber` chair profile, default `'Signature Haircut'` `Service`, optional `BarberGroup` membership, and `AuditLog`. |
| `PATCH /api/admin/barbers/:barberId/status` | `admin` | Activate or deactivate a barber (`isActive`). |
| `GET /api/admin/shops` *(alias `/groups`)* | `admin` | List all Barber Shops with Wilaya/Baladia, `barberCount`, and populated barbers. |
| `POST /api/admin/shops` *(alias `/groups`)* | `admin` | Create a new Barber Shop with Algeria `wilayaCode`, `baladia`, and assigned barbers. |
| `PATCH /api/admin/shops/:groupId` *(alias `/groups`)* | `admin` | Update Barber Shop name, description, Wilaya/Baladia, active state, or assigned barbers. |
| `DELETE /api/admin/shops/:groupId` *(alias `/groups`)* | `admin` | Delete a Barber Shop. |
| `GET /api/admin/audit-logs` | `admin` | Paginated administrative audit logs. |

---

## 7. Plugins, Middleware, Workers & Mobile Runtime

- **Express Security & Validation Middleware**:
  - `helmet` (`crossOriginEmbedderPolicy: false`, `frameguard: false` for preview iframe support, CSP disabled in dev).
  - `cors` (origin allowlist from `CORS_ORIGIN` in production, credentials enabled).
  - `express-rate-limit`: `apiRateLimiter` (200 req/min), `authRateLimiter` (40 req/15m), `otpRateLimiter` (12 req/10m).
  - `cookie-parser`, `express.json({ limit: '2mb' })`, Zod request validation (`validate.ts`), centralized `errorHandler.ts`.
- **Cryptography & Auth**:
  - `argon2` (Argon2id password hashing), `jsonwebtoken` (15m access / 7d refresh JWT), `crypto` HMAC-SHA256 for OTPs & SHA-256 for refresh token storage.
- **Real-Time & Async Workers**:
  - `sseBroker.ts` + `eventBus.ts`: Role-scoped live SSE broadcasting with `Last-Event-ID` buffer replay and 25s heartbeat keepalive.
  - `outboxRelay.ts`: Polls `OutboxEvent` every 2000ms (plus immediate trigger after commits) to publish events reliably with retry backoff.
  - `web-push`: VAPID-based Web Push adapter inside `NotificationProviderFactory`.
- **Frontend Stack & Tooling**:
  - **Vite 8** + `@vitejs/plugin-react`, **React 19**, **Tailwind CSS v4** (`@tailwindcss/vite`), **Motion** (`motion/react`), **Lucide React**.
  - `server.ts` mounts Vite middleware in development and serves `dist/` static build in production, binding port `3000` immediately while gating `/api/*` behind database/migration readiness.
- **Mobile Wrapper (Capacitor)**:
  - `@capacitor/core`, `@capacitor/cli`, `@capacitor/android` configured via `capacitor.config.ts` (`appId: com.barberly.app`, `webDir: dist`) and `android/`.
- **API Docs**:
  - `swagger-ui-express` serving OpenAPI 3.0.3 documentation at `/api/docs`.

---

## 8. Environment Variables & Scripts

See [`.env.example`](./.env.example) for the complete template.

| Variable | Required in Prod | Default (Dev) | Purpose |
| :--- | :--- | :--- | :--- |
| `NODE_ENV` | Yes | `development` | `development \| test \| production` |
| `PORT` | Optional | `3000` | HTTP server port |
| `APP_URL` / `CORS_ORIGIN` | Yes | `http://localhost:3000` | Allowed frontend origin(s) for CORS & links |
| `MONGODB_URI` | **Yes** | `""` | MongoDB Replica Set / Atlas URI (mandatory when `NODE_ENV=production`) |
| `DEV_IN_MEMORY_REPLSET` | No (ignored in prod) | `false` (`true` in `npm run dev`) | Boots ephemeral `MongoMemoryReplSet` for local dev/tests when `MONGODB_URI` is empty |
| `JWT_ACCESS_SECRET` | **Yes** (32+ chars) | Dev fallback string | Signs 15m JWT access tokens |
| `JWT_REFRESH_SECRET` | **Yes** (32+ chars) | Dev fallback string | Signs 7d JWT refresh tokens |
| `JWT_ACCESS_EXPIRES_IN` | No | `15m` | Access JWT lifetime |
| `JWT_REFRESH_EXPIRES_IN` | No | `7d` | Refresh JWT lifetime |
| `OTP_HMAC_SECRET` | **Yes** (32+ chars) | Dev fallback string | HMAC-SHA256 secret for hashing 4-digit OTP codes |
| `ENABLE_REGISTRATION_OTP` | No | `false` *(TODO)* | Enforces Step 2 email OTP verification during sign-up when `true` |
| `EXPOSE_DEV_OTP` | No | `true` | Exposes dev OTP preview in non-production responses when OTP is enabled |
| `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` | Recommended | `""` *(TODO)* | Keys required to activate browser Web Push delivery |
| `VAPID_SUBJECT` | No | `mailto:support@barberly.app` | VAPID contact URI |
| `GEMINI_API_KEY` | Optional | `""` | Server-side key placeholder if AI capabilities are added |

### NPM Scripts

- `npm run dev` — Starts `server.ts` with `DEV_IN_MEMORY_REPLSET=true` and Vite middleware on port `3000`.
- `npm start` — Starts `server.ts` against configured `MONGODB_URI`.
- `npm run build` — Builds frontend production bundle into `dist/`.
- `npm run lint` — Runs `tsc --noEmit` full-project TypeScript check.
- `npm test` — Runs the full Vitest suite (`vitest run`) sequentially against `MongoMemoryReplSet`.
- `npm run build:android` / `npm run cap:sync` — Builds `dist/` and syncs assets to `android/`.

---

## 9. Automated Testing

Located under `src/server/tests/` (`vitest.config.ts` uses single-worker fork isolation against `MongoMemoryReplSet` so real MongoDB ACID transactions are tested):

- **Unit (`unit/queuePolicyAndStateMachine.unit.test.ts`)**: Verifies `hybrid`, `fifo`, and `checked_in_first` queue sorting strategies and booking/queue state machine transition guards.
- **Auth Integration (`integration/auth.integration.test.ts`)**: Registration with OTP bypassed & OTP enabled, HMAC-SHA256 OTP verification, refresh token rotation + reuse family revocation, profile updates.
- **Booking, Queue & RBAC Integration (`integration/bookingAndQueue.integration.test.ts`)**: Immediate daily confirmation without time slots, idempotent replays, `serviceSnapshot` preservation, full queue lifecycle (`check-in` → manual `notify` → `start` → `complete`), duplicate notify rejection (`409`), chair isolation, and blocking barbers (`403`) from client bookings.
- **Admin Role Integration (`integration/adminSessions.integration.test.ts`)**: Verifies `admin` gets `403` on queue/chair/booking endpoints, non-admins get `403` on `/api/admin/*`, and admins can create/update/delete `BarberGroup`s (with accurate `barberCount`) and create new barbers who can log in immediately.
- **SSE, Cancel/Skip/Reset & Docs Integration (`integration/sseAndDocs.integration.test.ts`)**: OpenAPI `/api/docs.json`, real-time `ClientNotified` SSE frame delivery upon Outbox flush, no-show skip, client cancel, and safeguarded queue reset.
- **Concurrency Race Suite (`concurrency/bookingAndQueue.concurrency.test.ts`)**: Parallel race tests verifying zero overselling on the final daily spot (10 concurrent requests), contiguous unique queue numbers (8 concurrent bookings), single active chair enforcement, duplicate notify race prevention, and cancel-vs-start transaction consistency.

---

## 10. Remaining TODOs & Production Checklist

Items explicitly marked `TODO` in the codebase or required before a live production deployment:

### Missing / Unconfigured Environment Variables
1. **`MONGODB_URI` (Required in Production)**:
   - Currently empty in dev (`DEV_IN_MEMORY_REPLSET=true` uses temporary in-memory storage that wipes on restart).
   - Must point to a MongoDB **Replica Set** or **MongoDB Atlas** cluster (transactions require a replica set).
2. **`JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `OTP_HMAC_SECRET`**:
   - Development falls back to hardcoded placeholder strings; `assertProductionSecrets()` will refuse to boot in `NODE_ENV=production` unless unique 32+ character secrets are supplied.
3. **`APP_URL` & `CORS_ORIGIN`**:
   - Must be updated from `http://localhost:3000` to your deployed HTTPS domain(s).
4. **`VAPID_PUBLIC_KEY` & `VAPID_PRIVATE_KEY` (Optional / Web Push)**:
   - Empty by default (`WebPushNotificationAdapter` logs `VAPID keys not configured` and skips external push). Generate with `npx web-push generate-vapid-keys`.

### Codebase `TODO`s & Incomplete External Integrations
1. **External SMTP / Transactional Email & Step 2 Registration OTP**:
   - Currently **bypassed** (`ENABLE_REGISTRATION_OTP=false`) so newly registered clients receive an active session immediately (`TODO` comments in `.env.example`, `src/server/core/config/env.ts`, `src/server/modules/auth/auth.service.ts`, and `src/components/screens/AuthScreen.tsx`).
   - **To complete**: Add SMTP/provider env vars (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, or Resend/SendGrid key), implement `sendRegistrationOtpEmail()` in `auth.service.ts`, set `ENABLE_REGISTRATION_OTP="true"`, set `EXPOSE_DEV_OTP="false"` in prod, and restore the `"Step 1 of 2"` / `"Continue to Verification"` UI branch in `AuthScreen.tsx`.
2. **Firebase Cloud Messaging (FCM) / Mobile Push Delivery**:
   - `FcmNotificationAdapter` in `src/server/infrastructure/notifications/notificationProviders.ts` is currently a stub (`TODO: Wire Firebase Admin SDK / FCM HTTP v1 credentials`).
   - **To complete**: Configure Firebase service account credentials / FCM HTTP v1 client and integrate `@capacitor/push-notifications` in the Android build.
3. **Browser Service Worker for Background Web Push**:
   - Backend push subscription storage (`POST /api/users/me/push-subscription`) and `WebPushNotificationAdapter` are implemented, but no `public/sw.js` service worker or frontend `navigator.serviceWorker.register('/sw.js')` push permission prompt is wired yet for closed-tab notifications.
4. **Horizontal Scaling Concerns (if deploying >1 Node instance)**:
   - Replace in-memory `EventEmitter` SSE fan-out (`eventBus.ts` / `sseBroker.ts`) and in-memory `express-rate-limit` stores with Redis Pub/Sub and `rate-limit-redis`.
5. **Production Android API Base URL**:
   - Review `capacitor.config.ts` / `src/services/apiClient.ts` base URL configuration if hosting the Android APK separately from the API server origin.
