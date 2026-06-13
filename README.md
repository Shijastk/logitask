# Product & Order Management Dashboard

A full-stack admin dashboard for managing a product catalog, processing orders through their lifecycle, and surfacing store analytics. The backend is a FastAPI service over a SQLAlchemy/SQLite data model; the frontend is a React 18 single-page app built with Vite and organized using Feature-Sliced Design.

The repository is split into two independent applications:

```
.
├── backend/    # FastAPI + SQLAlchemy 2.0 + Pydantic v2 API
└── frontend/   # React 18 + TypeScript + Vite + Tailwind v4 SPA
```

---

## Features

- **Product catalog** — create, edit, and archive products with multi-image galleries, SKUs, pricing, cost, and per-product low-stock thresholds.
- **Order processing** — place orders with atomic stock validation, then move them through an enforced status lifecycle (pending → confirmed → processing → shipped → delivered, plus cancelled and returned paths).
- **Status history** — every order keeps a full audit trail of status transitions with timestamps and notes.
- **Dashboard analytics** — revenue and order trends, status distribution, top sellers, and low-stock alerts, computed in SQL rather than in application code.
- **Dark mode** — FOUC-safe theme switching backed by an OKLCH design-token system.

---

## Tech Stack

### Backend

| Concern              | Choice                                                 |
| -------------------- | ------------------------------------------------------ |
| Framework            | **FastAPI** 0.136 (ASGI, served by Uvicorn 0.49)       |
| ORM / data layer     | **SQLAlchemy 2.0** (typed, modern `select()` style)    |
| Validation / schemas | **Pydantic v2** + `pydantic-settings`                  |
| Database             | **SQLite** by default (any SQLAlchemy URL supported)   |
| Testing              | **pytest** 8                                           |

The backend follows a layered architecture — `api` (routers) → `services` (business rules) → `repositories` (data access) → `models` (ORM tables) — with `schemas` (Pydantic) defining the request/response contract at the edge.

### Frontend

| Concern            | Choice                                                          |
| ------------------ | -------------------------------------------------------------- |
| Framework          | **React 18.3**                                                  |
| Language           | **TypeScript 5.7** in strict mode (see below)                  |
| Build tool         | **Vite 8** with `@vitejs/plugin-react`                         |
| Styling            | **Tailwind CSS v4** with an **OKLCH** design-token system      |
| Data fetching      | **TanStack Query v5** (server-state cache)                     |
| Routing            | **React Router v7**                                            |
| Forms              | **React Hook Form** + **Zod** resolver                         |
| UI primitives      | **Radix UI**, **lucide-react** icons, **dnd-kit** drag-and-drop |
| Charts             | **Recharts**                                                   |
| HTTP               | **axios**                                                      |
| Architecture       | **Feature-Sliced Design**                                      |

#### TypeScript strict configuration

`tsconfig.app.json` runs well beyond the default `strict` flag. The full guardrail set:

- `strict: true`
- `noUnusedLocals` / `noUnusedParameters`
- `noFallthroughCasesInSwitch`
- `noUncheckedIndexedAccess` — indexed access is typed as possibly `undefined`
- `noUncheckedSideEffectImports`
- `verbatimModuleSyntax` — explicit `import type` for type-only imports

#### Tailwind v4 + OKLCH

Design tokens are authored once as raw **OKLCH** values in `:root` and `.dark` (the source of truth — easy to reason about in lightness/chroma/hue and to keep WCAG-AA contrast across both themes), then mapped onto Tailwind's color, radius, and shadow scales via `@theme inline`. Utilities like `bg-primary`, `text-muted-foreground`, and `shadow-card` resolve straight to those tokens.

#### Feature-Sliced Design

The frontend `src/` tree is organized into FSD layers, imported strictly top-down:

```
src/
├── app/        # composition root: providers, router, global styles
├── pages/      # route-level screens (dashboard, orders, products, order-details)
├── widgets/    # composite UI blocks (order-table, analytics-charts, global-search, …)
├── features/   # user actions (order-status-update, product-archive, product-create-edit)
├── entities/   # domain models + their API/queries (product, order, category, dashboard)
└── shared/     # framework-agnostic primitives: ui kit, api client, lib, config
```

Each slice exposes a public API through its `index.ts` barrel; higher layers depend only on lower ones.

---

## Getting Started

### Prerequisites

- **Python 3.11+**
- **Node.js 20+** (Vite 8 requires a modern Node runtime)

Run the backend and frontend in two separate terminals.

### Backend setup

From the repository root:

```bash
cd backend

# 1. Create and activate a virtual environment
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate

# 2. Install dependencies
pip install -r requirements.txt

# 3. Seed the database with demo data (idempotent)
python -m app.seed

# 4. Run the development server
uvicorn app.main:app --reload
```

The API is now available at **http://localhost:8000**:

- Interactive docs (Swagger UI): http://localhost:8000/docs
- Health check: http://localhost:8000/health

> **Seeding notes.** `python -m app.seed` populates 3 categories, 24 products (including deliberate low- and out-of-stock items), and 40 historical orders across the full status spectrum so the dashboard charts have meaningful data. It is **idempotent** — running it against an already-populated database is a no-op. Tables are created automatically on first run.

#### Configuration

Settings are read from the environment (or an optional `backend/.env` file) via `pydantic-settings`. Common overrides:

| Variable           | Default                                              | Purpose                                  |
| ------------------ | ---------------------------------------------------- | ---------------------------------------- |
| `DATABASE_URL`     | `sqlite:///./app.db`                                 | Any SQLAlchemy connection URL            |
| `CORS_ORIGINS`     | `http://localhost:5173,http://127.0.0.1:5173`        | Comma-separated allowed origins          |
| `API_PREFIX`       | `/api`                                               | Route prefix for all routers             |
| `UPLOAD_DIR`       | `uploads`                                            | Where product images are stored          |
| `MAX_UPLOAD_SIZE_MB` | `5`                                                | Per-file image upload limit              |

#### Running the tests

```bash
cd backend
pytest
```

### Frontend setup

In a second terminal, from the repository root:

```bash
cd frontend

# 1. Install dependencies
npm install

# 2. Run the development server
npm run dev
```

The app is served at **http://localhost:5173** and talks to the backend at `http://localhost:8000`. Make sure the backend is running and that the frontend origin is listed in `CORS_ORIGINS`.

#### Available scripts

| Command           | Description                                          |
| ----------------- | ---------------------------------------------------- |
| `npm run dev`     | Start the Vite dev server with HMR                   |
| `npm run build`   | Type-check (`tsc -b`) and produce a production build |
| `npm run preview` | Preview the production build locally                 |
| `npm run lint`    | Run ESLint across the project                        |
| `npm run format`  | Format `src/` with Prettier                          |

---

## Production Quality Highlights

**Atomic transactions.** Order creation runs entirely inside a single database transaction: stock checks, stock decrements, line-item snapshots, total calculation, and the opening status-history row all commit together or not at all. Any failure — most commonly insufficient stock — rolls back every change, so no order is written and no inventory is consumed. Duplicate product lines in a request are collapsed and validated against their true cumulative quantity.

**RFC 9457 problem details.** Every error response is a structured problem-details document served with the `application/problem+json` media type and the standard `type`, `title`, `status`, `detail`, and `instance` fields (validation failures add an `errors` array). Centralized exception handlers translate domain errors, integrity violations (returned as a clean `409` rather than a `500`), request-validation errors, and unexpected exceptions into this consistent shape. A per-request `X-Request-ID` is echoed on both the response headers and the error body so client-reported failures can be correlated with server logs.

**Performance optimization.** Dashboard analytics — revenue and order trends, status distribution, top sellers, and stock metrics — are computed with SQL aggregation (`GROUP BY`, `SUM`, filtered `COUNT`) at the database rather than by loading rows into Python. List endpoints are paginated and filterable server-side, and order lifecycle transitions are validated against an explicit transition map so invalid state changes are rejected before any write.

**Lifecycle integrity.** Order status moves are gated by a declared transition table; payment and fulfillment statuses are derived as side effects of reaching a status, keeping the order's derived state consistent without a separate workflow engine. Each transition appends to an immutable status-history trail.

**Secure-by-default CORS.** Allowed origins are whitelisted via settings, and HTTP methods and headers are pinned to exactly what the API uses — not a wildcard — so credentialed cross-origin requests stay locked to the intended surface.

---

## Project Structure

```
backend/
├── app/
│   ├── api/            # FastAPI routers (products, categories, orders, dashboard)
│   ├── core/           # config, database engine, exception types
│   ├── models/         # SQLAlchemy ORM models
│   ├── repositories/   # data-access layer (incl. analytics aggregation)
│   ├── schemas/        # Pydantic request/response schemas + enums
│   ├── services/       # business logic (transactions, lifecycle rules)
│   ├── seed.py         # idempotent demo-data seeder
│   └── main.py         # app factory, middleware, exception handlers
├── tests/              # pytest suite
└── requirements.txt

frontend/
├── src/
│   ├── app/            # providers, router, global styles
│   ├── pages/          # route screens
│   ├── widgets/        # composite UI blocks
│   ├── features/       # user-facing actions
│   ├── entities/       # domain models + API
│   └── shared/         # ui kit, api client, lib, config
├── tsconfig.app.json   # strict TypeScript config
└── vite.config.ts
```
