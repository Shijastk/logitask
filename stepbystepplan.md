# Product & Order Management Dashboard — Research-Backed Implementation Plan

## Context

A **frontend developer practical screening task** (FastAPI + React + TypeScript) due **today, 2026-06-13, 9:00 PM**. The goal is a production-ready, premium-feeling SaaS admin dashboard for **Product Management**, **Order Management**, and **Analytics**, on a clean-architecture FastAPI + SQLite API. The working directory `c:\Users\divya\Desktop\01_Projects\logai` is empty (greenfield).

This plan is grounded in extensive research across 16 areas (4 parallel research agents → official docs + design systems + production case studies). Decisions below are **evidence-based**, not template-driven. During implementation, before each major feature I will state: (1) what was researched, (2) approaches considered, (3) why the chosen one fits, (4) how it improves usability/maintainability/scalability/accessibility/quality — as the user requested.

**User-locked design direction:** shadcn/ui + Tailwind v4 · Light + Dark toggle (persisted) · Indigo/Violet accent.

**Strategy given the deadline:** build the full happy-path end-to-end first (working data → working screens), then polish (skeletons, empty/error states, a11y, micro-interactions, docs). Per the user's instructions: start from official scaffolds, keep structure lean, add folders only when a feature needs them — no premature abstraction.

**Out of scope** (not in requirements): authentication/authz, customer storefront, real payment gateway, Alembic (SQLite + `create_all` + idempotent seed is sufficient and leaner). Security best practices that DO apply (input validation, CORS, file-upload validation, ORM-parameterized queries, no secrets in repo) are addressed.

---

## Research Decision Log (evidence → choice)

Each row: **researched → considered → chosen + why**. Key sources cited.

| Area | Considered | Chosen & why |
|---|---|---|
| **Navigation / IA** | bottom-nav vs top-nav vs persistent sidebar | **Persistent left sidebar (collapsible to icon rail) + mobile drawer (Sheet)**. Proven in Shopify/Linear/Atlassian for multi-section admin; scales without redesign; Radix/shadcn Sheet gives accessible mobile drawer. Content prioritized top-down (KPIs → charts → tables). [NN/g vertical-nav, Shopify Polaris] |
| **Product create/edit** | modal vs full-page wizard vs side sheet | **Side Sheet with grouped sections** (Basics · Pricing & Inventory · Media). Keeps list context, works on mobile (full-width), avoids heavy multi-step wizard (deadline + don't over-engineer). [Material 3 side sheets, Smashing modal-vs-page] |
| **Order detail** | stepper-only vs tabs vs timeline+summary | **Vertical status timeline + right summary panel**, fed by an `order_status_history` table. Shows full history (support/audit), handles non-linear lifecycle, stacks on mobile. [NN/g status trackers, Stripe/Shopify] |
| **Data tables** | offset vs cursor; client vs URL state | **Offset pagination** (page/page_size, server max 100), **TanStack Table v8** headless + shadcn, **debounced search (~350ms)**, sticky header, right-aligned numerics, **card-stack on mobile**, dedicated empty/loading/error states. [TanStack Table, NN/g data-tables, Polaris] |
| **Analytics / charts** | many chart types vs strategic minimum | **Recharts**: line/area = Sales Trend over time; donut (≤6 slices) = Order Distribution; horizontal bar/list = Top Products; **KPI cards = big number + delta arrow/% + optional sparkline**, abbreviated numbers ($1.2M). Color-blind-safe palette + text labels (not color alone). [Sigma 5 C's, NN/g] |
| **Forms** | on-submit vs on-blur vs hybrid | **RHF + Zod (zodResolver)**, **hybrid validation** (onBlur → re-validate onChange after first error), inline errors with `aria-describedby`, **unsaved-changes guard** (router blocker), **drag-drop image upload with preview + type/size validation**. [react-hook-form, Cloudscape unsaved-changes] |
| **Design system** | hex/HSL vs OKLCH; numeric vs semantic tokens | **Tailwind v4 `@theme` OKLCH tokens**, semantic colors (primary/success/warning/danger/info + per-status order/product colors), 8px spacing scale, 4–6 semantic shadow levels, Inter type scale. **FOUC-safe inline theme script** + localStorage + `prefers-color-scheme`. [Tailwind v4 docs, shadcn theming] |
| **Accessibility** | manual ARIA vs Radix primitives | **Radix-backed shadcn** (focus trap, ESC, ARIA roles handled), semantic `<label>`/`aria-invalid`/`aria-describedby` on forms, WCAG AA contrast in both themes, visible `focus-visible` rings, `prefers-reduced-motion` gates, ≥44px touch targets. [Radix a11y, WCAG 2.1, MDN] |
| **React arch** | flat feature-folders vs Feature-Sliced Design; Redux vs Query | **Feature-Sliced Design (FSD)** — strict layers `app → pages → widgets → features → entities → shared`, unidirectional imports, per-slice public APIs, `ui/model/api/lib` segments. Enforces high code quality + scalable boundaries the task grades on. **TanStack Query v5** for server state: **query hooks + key factories in `entities`**, **mutations in `features`**, targeted invalidation + optimistic status updates. **URL search params** drive table state (shareable/back-safe). Route-level **lazy + Suspense + ErrorBoundary** in `app`. [feature-sliced.design, TkDodo, TanStack v5] |
| **TypeScript** | hand-written types vs schema-inferred | **Strict mode** (incl. `noUncheckedIndexedAccess`), **Zod schemas as source of truth → `z.infer` types**, discriminated unions + `never` exhaustiveness for status handling, no `as` casts (type guards / parse). [Zod, Sentry strict guide] |
| **FastAPI arch** | by-layer vs by-feature; sync vs async | **By-layer** (api/services/repositories/schemas/models/core) — matches the task's explicit grading criteria. **Sync SQLAlchemy 2.0** — correct & simplest for single-file SQLite; async/aiosqlite adds complexity without benefit here. **DI via `Depends(get_db)`** generator. [zhanymkanov best-practices, FastAPI docs] |
| **API design** | bare vs enveloped; custom vs RFC error | **List endpoints enveloped** (`items` + `pagination`), single resources bare. **RFC 9457-style error body** (`type/title/status/detail/instance`) via centralized exception handlers. Correct status codes (201/204/404/409/422). OpenAPI at `/docs`. [Microsoft REST, RFC 9457] |
| **Database** | snapshot-all vs FK-only; single vs reserved stock | **Order-item snapshots** (product name/sku/unit_price captured at order time) for audit/refund accuracy. **Single `stock_quantity`** decremented in a transaction on order create (reserved/available split noted as documented extension — leaner for scope). Indexes on sku, order_number, status, created_at, FKs. CHECK/UNIQUE/NOT NULL constraints; `PRAGMA foreign_keys=ON`. [SQLAlchemy 2.0, order-snapshot pattern] |
| **Performance** | — | Route-based code splitting, per-endpoint `staleTime` (products 5m, orders 30s, dashboard 60s), debounced search, `React.memo`/`useMemo` on heavy table/chart, Vite build. Virtualization deferred (not needed at seed scale). [TanStack caching, web.dev] |
| **Production/DX** | — | `pydantic-settings` + `.env(.example)`, structured JSON logging with request-id middleware, README + `docs/API.md` + `docs/SCHEMA.md`, ESLint + Prettier, consistent naming. |

Representative citations: shadcn/ui, Radix a11y (radix-ui.com), Tailwind v4 (tailwindcss.com/blog/tailwindcss-v4), TanStack Query v5 + TkDodo (tkdodo.eu/blog/effective-react-query-keys), TanStack Table, react-hook-form.com, zod.dev, NN/g (nngroup.com — data-tables, vertical-nav, status-tracker), Shopify Polaris, Material 3, RFC 9457, Microsoft REST API Guidelines, zhanymkanov/fastapi-best-practices, SQLAlchemy 2.0 docs. (Full URL list captured in research; condensed into `docs/` references.)

---

## Repository Structure (monorepo)

```
logai/
  README.md                # setup, scripts, architecture, decisions
  docs/ API.md  SCHEMA.md  # endpoint reference + DB schema/ER + research refs
  backend/
    app/
      main.py             # app factory: routers, CORS, static mount, exception handlers, logging, PRAGMA FK
      core/               # config.py (pydantic-settings), database.py (engine/Session/get_db), logging.py, exceptions.py, pagination.py
      models/             # SQLAlchemy 2.0: category, product, order, order_item, order_status_history
      schemas/            # Pydantic v2: enums.py, product, order, category, dashboard, common (Page[T], Error)
      repositories/       # category_repo, product_repo, order_repo, analytics_repo  (CRUD/query only)
      services/           # product_service, order_service, dashboard_service, category_service (business rules)
      api/                # routers: products, orders, categories, dashboard, uploads ; deps.py
      seed.py             # idempotent demo data (categories, ~24 products, ~40 orders w/ history)
    uploads/              # product images, served at /static/uploads
    requirements.txt  .env.example
  frontend/               # Vite react-ts scaffold, evolved into Feature-Sliced Design (FSD)
    src/
      main.tsx            # Vite entry → renders app/
      app/                # LAYER 1 — composition root
        providers/        # QueryClientProvider, ThemeProvider, RouterProvider, AppErrorBoundary
        router/           # route table (lazy/code-split), Suspense fallbacks
        styles/           # index.css: Tailwind v4 + @theme OKLCH tokens, base layer
        App.tsx
      pages/              # LAYER 2 — full-screen views (compose widgets + features)
        dashboard/        # ui/DashboardPage.tsx, index.ts
        products/         # ui/ProductsPage.tsx (list)
        product-details/  # ui/ProductDetailsPage.tsx
        orders/           # ui/OrdersPage.tsx (list)
        order-details/    # ui/OrderDetailsPage.tsx
      widgets/            # LAYER 3 — complex combined UI blocks
        app-shell/        # Sidebar + Topbar + responsive layout (Sheet drawer)
        analytics-charts/ # KpiGrid + SalesTrendChart + OrderDistributionChart + TopProducts
        product-table/    # ProductTable (table + filters + pagination wired)
        order-table/      # OrderTable
        order-detail-view/# items + customer/shipping + payment/fulfillment + timeline composition
      features/           # LAYER 4 — user actions / interactions (mutations live here)
        product-create-edit/ # ProductFormSheet (RHF+Zod, image upload, unsaved guard)
        product-archive/     # ArchiveDialog (ConfirmDialog + archive mutation)
        order-status-update/ # StatusUpdateMenu (valid-transition-only, optimistic mutation)
        product-filters/  orders-filters/  table-search/  # filter + debounced search controls
      entities/           # LAYER 5 — domain state (types, zod schemas, query hooks + key factories, presentational UI)
        product/          # model/ (Product type, productKeys, useProducts/useProduct), api/, ui/ (ProductStatusBadge, ProductCard)
        order/            # model/ (Order type, orderKeys, useOrders/useOrder), api/, ui/ (OrderStatusBadge, OrderTimeline)
        category/         # model/ (Category type, useCategories), api/
      shared/             # LAYER 6 — reusable, domain-agnostic foundation
        ui/               # shadcn primitives + StatCard, DataTable, Pagination, EmptyState, ErrorState, ConfirmDialog, ThemeToggle, ImageUpload
        api/              # axios client + interceptors, queryClient, base types (Page<T>, ApiError)
        lib/              # utils (cn, formatCurrency/number/date), hooks (useDebounce, useTheme, useTableParams)
        config/           # env access, app constants
    tsconfig (strict)  eslint (+ FSD import-boundary rule)  prettier  components.json  .env
```

**FSD rules enforced:** unidirectional imports only — a slice may import from layers strictly **below** it (`app → pages → widgets → features → entities → shared`); never sideways within a layer, never upward. Every slice exposes a **public API via `index.ts`** (consumers import the slice barrel, not deep paths). Each slice is internally organized into **segments** (`ui/`, `model/`, `api/`, `lib/`, `config/`). Convention: **read/query hooks + key factories live in `entities`**; **write/mutation logic lives in `features`**; `shared` depends on nothing else.

---

## Database Schema

- **categories**: id, name, slug (unique), description, created_at.
- **products**: id, name, sku (unique, indexed), description, category_id→categories, price (Numeric), cost (Numeric), currency, stock_quantity, low_stock_threshold, status (`active|draft|archived`), image_url, created_at, updated_at. *Low stock = active AND stock_quantity ≤ low_stock_threshold.*
- **orders**: id, order_number (unique), customer_name, customer_email, shipping_address, status (`draft|pending|confirmed|processing|shipped|delivered|cancelled|returned`), payment_status (`pending|paid|refunded|failed`), fulfillment_status (`unfulfilled|partial|fulfilled|returned`), subtotal, tax, shipping, total, currency, notes, created_at, updated_at.
- **order_items**: id, order_id→orders (cascade), product_id→products, **product_name + sku + unit_price (snapshot)**, quantity, line_total. CHECK quantity>0, unit_price≥0.
- **order_status_history**: id, order_id→orders (cascade), from_status, to_status, note, created_at — powers the order timeline/activity feed.

Relationships: Category 1—N Product; Order 1—N OrderItem; Product 1—N OrderItem; Order 1—N StatusHistory. Enums declared once in `schemas/enums.py`, reused by models + API. Indexes: sku, order_number, status, created_at, FKs. `PRAGMA foreign_keys=ON`.

---

## Backend APIs

List endpoints support `search`, relevant `filter`s, `sort`, `page`/`page_size` → return `Page[T]` = `{ items, pagination: { page, page_size, total, pages } }`. Errors use a consistent problem-details body via centralized handlers.

- **Products:** `POST /api/products` · `GET /api/products` (search name/sku; filter category/status/low_stock; sort) · `GET /api/products/{id}` · `PATCH /api/products/{id}` · `POST /api/products/{id}/archive` · `POST /api/products/{id}/image` (multipart; validates type+size).
- **Categories:** `GET /api/categories` · `POST /api/categories`.
- **Orders:** `POST /api/orders` (validates stock, snapshots items, computes totals, decrements stock, writes initial history — all in one transaction) · `GET /api/orders` (search number/customer; filter status/payment/fulfillment; date range) · `GET /api/orders/{id}` (with items + history) · `PATCH /api/orders/{id}/status` (validated lifecycle transition + history row + toast-friendly response).
- **Dashboard:** `GET /api/dashboard/summary` (total/active products, low-stock, total/pending orders, revenue, AOV) · `GET /api/dashboard/sales-trend?days=30` · `GET /api/dashboard/order-distribution` · `GET /api/dashboard/top-products?limit=5`.

Cross-cutting: custom exceptions (`NotFoundError`, `ConflictError`, `ValidationError`, `InsufficientStockError`) → handlers returning consistent envelope + server-side structured log; request-id middleware; `extra="forbid"` on input schemas; CORS limited to frontend origin.

---

## Frontend Implementation Notes

The frontend is built with **Feature-Sliced Design**; notes below are grouped by FSD layer.

- **`shared`:** Tailwind v4 `@theme` OKLCH tokens (indigo/violet ramp, neutral grays, semantic + per-status colors), Inter, 8px spacing, semantic shadows/radius live in `app/styles` but are consumed via `shared/ui`. `shared/ui` holds shadcn primitives + `StatCard`, `DataTable`, `Pagination`, `EmptyState`, `ErrorState`, `ConfirmDialog`, `ThemeToggle`, `ImageUpload`. `shared/api` holds the axios client + interceptors, `queryClient`, and base types (`Page<T>`, `ApiError`). `shared/lib` holds `useDebounce`, `useTheme`, `useTableParams` (URL state) + formatters.
- **`entities`:** `product`/`order`/`category` each own their zod schema + inferred types, **query hooks and key factories** (e.g. `useProducts`, `productKeys`), api callers, and presentational UI (`OrderStatusBadge`, `OrderTimeline`, `ProductStatusBadge`). No mutations here.
- **`features`:** user actions = mutations + their controls — `product-create-edit` (side `Sheet`, RHF+Zod sectioned form, drag-drop image upload + preview, unsaved-changes guard), `product-archive` (ConfirmDialog + archive mutation, optimistic), `order-status-update` (`StatusUpdateMenu` offering only valid next transitions, optimistic + sonner toast), plus `*-filters` and `table-search` (debounced).
- **`widgets`:** `app-shell` (collapsible sidebar/icon-rail → Sheet drawer on mobile + topbar with global search + theme toggle), `analytics-charts` (KPI grid + SalesTrend area + OrderDistribution donut + TopProducts bar/list), `product-table`/`order-table` (DataTable + filters + pagination wired), `order-detail-view` (items + customer/shipping + payment/fulfillment panels + vertical status timeline).
- **`pages`:** `dashboard`, `products`, `product-details`, `orders`, `order-details` — thin compositions of widgets + features.
- **`app`:** providers (QueryClient, Theme, Router, `AppErrorBoundary`), lazy/code-split route table under `Suspense` skeletons, global styles, FOUC-safe inline theme script in `index.html`.
- **Quality (cross-cutting):** loading/skeleton/empty/error states everywhere; confirm dialogs for destructive actions; toasts; hover/focus-visible states; transitions honoring `prefers-reduced-motion`; full keyboard a11y (Radix); responsive to mobile (table → card-stack). `tsconfig` strict; ESLint (with an FSD import-boundary rule) + Prettier clean.

---

## Build Order

1. **Backend**: scaffold → core (config/db/logging/exceptions/pagination) → enums+models → schemas → repositories → services → routers → seed → verify every endpoint in `/docs`.
2. **Frontend scaffold**: Vite react-ts → Tailwind v4 → shadcn init → tokens + theme toggle → api client + queryClient + types → AppShell + lazy router.
3. **Dashboard** (summary + 3 charts).
4. **Products** (list/filter/CRUD/image/archive/detail).
5. **Orders** (list/filter/detail/timeline/lifecycle).
6. **Polish & docs**: states, responsive, a11y, micro-interactions; README + docs/API.md + docs/SCHEMA.md; final `tsc`/lint/build pass.

Per the user's request, each of steps 3–5 begins with a short written rationale (researched / considered / chosen / impact) before its code.

---

## Verification

- **Backend:** `uvicorn app.main:app --reload`; exercise every endpoint in `/docs` — create product + image upload; list/filter/paginate; create order → stock decrements + totals correct + history written; invalid status transition → 409; all 4 dashboard endpoints return seeded data.
- **Frontend:** `npm run dev`; click through dashboard → products (create/edit/archive/filter/search/paginate/upload) → orders (filter/detail/status change). Toggle light/dark; resize to mobile; verify skeleton/empty/error states and unsaved-changes guard. `npm run build` + `tsc --noEmit` (strict) + `npm run lint` all clean.
- **Docs:** README setup commands run cleanly from scratch (backend: venv + install + seed + run; frontend: install + run).

---

## Deliverables

Production-quality React frontend · functional FastAPI backend · clean (layered) architecture · `docs/API.md` · `docs/SCHEMA.md` · setup instructions + professional `README.md`.
