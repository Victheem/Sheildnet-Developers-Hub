# SHIELDNET HUB — STAGE 2 BACKEND & FRONTEND INTEGRATION PLAN

## Overview
This architectural plan establishes how `PlatformContext.tsx` and the frontend dashboards will transition from in-memory state (`mockDatabase.ts`) to the persistent PostgreSQL backend with zero breaking changes or visual regressions.

---

## 1. Architectural Strategy: Service Layer Pattern

Rather than refactoring all React components to call `fetch(...)` directly, `PlatformContext.tsx` will remain the single source of truth for the React component tree. A new client API service layer (`src/services/api.ts`) will encapsulate all HTTP communication with the Express backend.

```
┌────────────────────────────────────────────────────────┐
│               Frontend Presentation Layer              │
│    Marketplace, Super Admin, Developer Dashboard,      │
│    Sales Manager, Property Agent, Finance, Buyer       │
└───────────────────────────▲────────────────────────────┘
                            │ (Unchanged Component Props & Hooks)
┌───────────────────────────┴────────────────────────────┐
│                  PlatformContext.tsx                   │
│      - SWR / Cache state                               │
│      - Optimistic UI updates                           │
│      - Toast notifications & error boundaries          │
└───────────────────────────▲────────────────────────────┘
                            │ (Async Service Methods)
┌───────────────────────────┴────────────────────────────┐
│                  src/services/api.ts                   │
│      - getEstates(), getPlots(), createPlot()          │
│      - submitEnquiry(), assignLead()                   │
│      - requestReservation(), approveReservation()      │
│      - recordPayment(), verifyPayment()                │
└───────────────────────────▲────────────────────────────┘
                            │ (HTTP REST + JSON)
┌───────────────────────────┴────────────────────────────┐
│                    Express Backend                     │
│               (/api/estates, /api/plots, etc.)         │
│      - RBAC Middleware (requireAuth, verifyRole)       │
│      - Server Guardrails                               │
└───────────────────────────▲────────────────────────────┘
                            │ (Drizzle ORM Queries)
┌───────────────────────────┴────────────────────────────┐
│               PostgreSQL Database (Cloud SQL)          │
│      - 11 Relational Tables with Foreign Keys          │
│      - Unique Constraints & Audit Logs                 │
└────────────────────────────────────────────────────────┘
```

---

## 2. Gradual 4-Phase Migration Roadmap

### Phase 2.1: Read-Only Data Hydration (No UI mutations affected)
1. Implement Express GET routes:
   - `GET /api/developers` -> returns active developers
   - `GET /api/estates` -> returns selling estates
   - `GET /api/plots` -> returns demarcated plots for active estate
2. In `PlatformContext.tsx`:
   - Initialize state with fallback defaults from `mockDatabase.ts`.
   - In `useEffect()`, call `api.getEstates()` and `api.getPlots()`. If successful, hydrate state from PostgreSQL. If the server is offline, cleanly fall back to `mockDatabase.ts` without throwing exceptions or showing blank pages.

### Phase 2.2: Sales Pipeline & Inbound Enquiries
1. Implement POST routes:
   - `POST /api/leads` (Public enquiry submission from marketplace)
   - `PATCH /api/leads/:id/assign` (Sales manager agent assignment)
   - `POST /api/viewings` (Site inspection booking)
2. In `PlatformContext.tsx`:
   - Update `submitMarketplaceEnquiry()` to execute `api.createLead()`. Apply optimistic UI updates immediately, followed by server response reconciliation.

### Phase 2.3: Reservations & Anti-Double-Booking Locking
1. Implement Reservation routes with PostgreSQL Transactions:
   - `POST /api/reservations`:
     - Opens database transaction (`db.transaction(...)`).
     - Verifies `plot.status === 'AVAILABLE'`.
     - Inserts reservation with `PENDING_APPROVAL`.
     - Transaction fails if another active reservation already exists due to the `unique_active_plot_reservation_idx` constraint.
   - `POST /api/reservations/:id/approve`:
     - Updates reservation to `APPROVED`.
     - Updates plot status to `RESERVED` and attaches buyer ID.
     - Decrements estate `availablePlots` and increments `reservedPlots`.

### Phase 2.4: Finance Two-Officer Reconciliation & Buyer Passport
1. Implement Finance routes:
   - `POST /api/payments`: records payment with status `AWAITING_VERIFICATION`.
   - `POST /api/payments/:id/verify`:
     - Verified exclusively by authorized `FINANCE_OFFICER`.
     - Generates cryptographically verifiable receipt reference `SHN-REC-2026-XXXX`.
     - Automatically updates plot status to `SOLD` if threshold is met.
   - `GET /api/buyer/passport`: returns authenticated buyer's title documents, allocation milestone, and verified receipts.

---

## 3. Preservation Guarantees

1. **Zero UI Rewrite**: Dashboards will continue reading from `usePlatform()`. Component signatures remain identical.
2. **Offline Fallback**: If PostgreSQL connection is interrupted, `PlatformContext.tsx` logs a warning and maintains session state gracefully.
3. **Multi-Tenant Protection**: Every database query in `src/services/` will enforce `developer_id` parameters to prevent cross-tenant information disclosure.
