# Architecture Specification — Daily Expenses

## 1. Overview
Daily Expenses follows a layered, decoupled full-stack architecture combining a React single-page application (SPA) front-end, an Express REST API backend, a PostgreSQL relational database layer, an asynchronous background scheduler, and an Android native NotificationListener integration bridge.

---

## 2. System Architecture Diagram

```
[ Android Device ]
    │
    ├─► NotificationListenerService ──(HTTPS JSON)──┐
    │                                              │
[ React SPA UI ] ─────────────────────────────────┼─► [ Express API Server (Node.js/TS) ]
                                                   │       │
                                                   │       ├── Controller / Service Layer
                                                   │       ├── UPI Pattern Parser Engine
                                                   │       ├── Daily Cron Scheduler (21:00 IST)
                                                   │       └── Auth Middleware (JWT + Rate Limiter)
                                                   │               │
                                                   └───────────────┼──► [ PostgreSQL / Persistent Engine ]
```

---

## 3. Key Architectural Components

### Backend Layering
- **Controller Routes** (`/src/server/routes/apiRouter.ts`): Exposes REST API endpoints, applies authentication and request validation.
- **Service Layer** (`/src/server/services/`):
  - `authService.ts`: Manages password hashing, JWT signing, user profile updates.
  - `expenseService.ts`: Handles expense CRUD, duplicate detection, merchant rule updates.
  - `upiParserService.ts`: Parses raw bank SMS / notification text using regex patterns and confidence scoring.
  - `budgetService.ts`: Calculates monthly utilization and triggers warning alerts (80% / 100%).
  - `reportService.ts`: Aggregates daily, weekly, monthly statistics and formats CSV exports.
  - `notificationService.ts`: Dispatches daily expense summaries and manages preferences.
  - `schedulerService.ts`: Runs background cron-style jobs checking every 60s for scheduled daily reports.
- **Database Layer** (`/src/server/db/store.ts`): Unified data store supporting PostgreSQL (`DATABASE_URL`) or persistent local storage fallback.

---

## 4. UPI Parsing & Duplicate Detection Mechanics

1. **Regex Pattern Parsing**: Extracts numeric amount (`Rs`, `INR`, `₹`), UPI Reference ID (`UPI Ref`, `Ref No`, `Txn ID`), and Merchant string (`paid to`, `to VPA`, `at`).
2. **Category Inference**: Checks user's custom merchant rules first (e.g. Swiggy &rarr; Food), then defaults to system keyword map.
3. **Duplicate Detection**: Searches for matches within the user's records based on UPI reference ID match OR exact amount + same date + merchant name substring.
