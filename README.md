# Marketplace

A small but realistic multi-seller marketplace (learning project). Several
sellers list products; buyers browse a catalog, add items to a cart, and place
orders. It is deliberately more than a CRUD app: it has real business rules
worth testing — cart totals, stock checks, price snapshots on purchase, and
per-role access control.

> All code, comments, and identifiers are in English. Inline UI text is in
> English too and could be localized later without touching the API contract.

## Tech stack

| Layer       | Technology                                                         |
| ----------- | ------------------------------------------------------------------ |
| Monorepo    | pnpm workspaces                                                    |
| Frontend    | React + Vite + TypeScript, React Router, TanStack Query, Axios     |
| Backend     | Node.js + Express + TypeScript                                     |
| ORM / DB    | Prisma 7 + PostgreSQL (Docker)                                     |
| Validation  | Zod (schemas shared between API and web via `@marketplace/shared`) |
| Auth        | JWT (access token) + bcrypt                                        |
| Tests       | Vitest (unit) + Supertest (integration)                            |
| Lint/format | ESLint + Prettier                                                  |

## Architecture overview

The backend follows a **moderate clean architecture**: four layers with the
**dependency rule** pointing strictly inward — outer layers know about inner
layers, never the reverse.

```
interfaces (Express)  ->  application (use-cases)  ->  domain (entities, rules)
        |                          |
        +------ infrastructure (Prisma repositories) -- implements ports from application
```

- **domain/** — entities and pure business rules (`Product`, `Cart`, `Order`,
  `OrderItem`, `User`). No imports of Express, Prisma, or axios — just TypeScript.
- **application/** — use-cases that orchestrate the domain and talk to
  repositories **only through interfaces** (`ports/`), e.g. `CreateOrderUseCase`.
- **infrastructure/** — Prisma implementations of those ports, JWT/bcrypt, and
  the checkout transaction. Prisma lives **only** here.
- **interfaces/** — thin Express layer: controllers pull data from the request,
  call a use-case, and return the response. No business logic.

### Why this makes the business logic testable without a database

The key is the **repository pattern**: an interface like `IProductRepository`
lives in `application/ports`, and its Prisma implementation lives in
`infrastructure/repositories`. In unit tests we inject **in-memory
implementations** (`tests/unit/in-memory/`) instead, so every business rule is
exercised in milliseconds with no database, no Express, and no network. The
domain+application layers reach **~90% statement coverage** this way (see
[Tests & coverage](#tests--coverage)).

A deeper write-up of the design decisions is in
[`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Monorepo layout

```
marketplace/
├── apps/
│   ├── api/         # Express backend (domain, application, infrastructure, interfaces)
│   └── web/         # React + Vite frontend
├── packages/
│   └── shared/      # @marketplace/shared — Zod request schemas + response DTO types
├── docs/
│   └── ARCHITECTURE.md
├── docker-compose.yml
├── PROJECT_PLAN.md
└── README.md
```

- **`apps/api`** (`@marketplace/api`) — the REST API and all business logic.
- **`apps/web`** (`@marketplace/web`) — the SPA. Talks to the API over HTTP only;
  it never imports from `apps/api`.
- **`packages/shared`** (`@marketplace/shared`) — the **single source of truth**
  for the request/response contract: Zod input schemas (used by the API for
  validation and by the web for form validation) and response DTO types (used by
  the API presenters and the web client). No types are duplicated between api and web.

## Prerequisites

- **Node.js ≥ 20** (tested on Node 24)
- **pnpm ≥ 9** (`npm install -g pnpm`)
- **Docker** + Docker Compose (for PostgreSQL)

## Setup (from zero)

```bash
# 1. Clone and install
git clone <repo-url> marketplace
cd marketplace
pnpm install

# 2. Create the env files (none are committed)
cp .env.example .env                       # docker compose (Postgres)
cp apps/api/.env.example apps/api/.env     # API + Prisma (DATABASE_URL, JWT_SECRET, ...)
cp apps/web/.env.example apps/web/.env.local   # web (VITE_API_URL)

# 3. Start PostgreSQL
pnpm db:up                                 # docker compose up -d

# 4. Generate the Prisma client, then apply migrations and seed demo data
pnpm db:generate                           # prisma generate (client is gitignored)
pnpm db:migrate                            # prisma migrate deploy
pnpm db:seed                               # categories, sellers, a buyer, products

# 5. Run the API (terminal 1)
pnpm dev:api                               # http://localhost:3000

# 6. Run the web app (terminal 2)
pnpm dev:web                               # http://localhost:5173
```

Open <http://localhost:5173> and log in with one of the
[demo accounts](#demo-accounts).

> The web app reads the API URL from `VITE_API_URL` (default
> `http://localhost:3000`). The API allows CORS from `CORS_ORIGIN` (default
> `http://localhost:5173`) — keep the web app on port 5173, or update
> `CORS_ORIGIN` in `apps/api/.env` if Vite picks a different port.

### Handy root scripts

| Script               | What it does                                   |
| -------------------- | ---------------------------------------------- |
| `pnpm db:up`         | `docker compose up -d` (PostgreSQL)            |
| `pnpm db:down`       | Stop the database container                    |
| `pnpm db:generate`   | (Re)generate the Prisma client                 |
| `pnpm db:migrate`    | Apply Prisma migrations (`migrate deploy`)     |
| `pnpm db:seed`       | Seed demo categories/users/products            |
| `pnpm db:studio`     | Open Prisma Studio                             |
| `pnpm dev:api`       | Run the API in watch mode                      |
| `pnpm dev:web`       | Run the Vite dev server                        |
| `pnpm test`          | Run the API test suite (unit + integration)    |
| `pnpm test:coverage` | Run tests with coverage (domain + application) |
| `pnpm typecheck`     | `tsc --noEmit` across all workspaces           |
| `pnpm lint`          | ESLint across the repo                         |
| `pnpm format`        | Prettier write                                 |

## Tests & coverage

```bash
pnpm db:up            # integration tests need Postgres running
pnpm test             # 70 tests: domain + application unit tests + Supertest integration
pnpm test:coverage    # coverage limited to src/domain + src/application
```

- **Unit tests** (domain + application) run against in-memory repositories — no
  database required.
- **Integration tests** (`apps/api/tests/integration`) run the real Express app
  against a separate `test` schema in the same Postgres instance; the schema is
  synced automatically by the Vitest `globalSetup`.

**Coverage (domain + application)** — the layers where the business logic lives:

| Metric     | Coverage   |
| ---------- | ---------- |
| Statements | **89.95%** |
| Branches   | 79.43%     |
| Functions  | 94.44%     |
| Lines      | 89.78%     |

Coverage is intentionally scoped to `src/domain` and `src/application` (see
`apps/api/vitest.config.ts`); the thin interfaces/infrastructure layers are
covered by the integration tests rather than chased for line coverage.

## Demo accounts

Seeded by `pnpm db:seed`. Same dev password for all accounts (local use only):

| Role   | Email                            | Password       |
| ------ | -------------------------------- | -------------- |
| Seller | `alice.seller@marketplace.test`  | `Password123!` |
| Seller | `bob.seller@marketplace.test`    | `Password123!` |
| Buyer  | `charlie.buyer@marketplace.test` | `Password123!` |

Log in as **Charlie** to browse, add to cart, and check out; log in as **Alice**
or **Bob** to manage products in the seller dashboard.

## API reference

Base URL: `http://localhost:3000`. Request bodies are JSON; authenticated
requests send `Authorization: Bearer <token>`.

| Method | Path                                  | Auth / role        | Description                                          |
| ------ | ------------------------------------- | ------------------ | ---------------------------------------------------- |
| GET    | `/health`                             | public             | Liveness check `{ ok: true }`                        |
| POST   | `/auth/register`                      | public             | Register → `{ token, user }` (201)                   |
| POST   | `/auth/login`                         | public             | Log in → `{ token, user }`                           |
| GET    | `/products`                           | public             | List products; `?categoryId=` filter                 |
| POST   | `/products`                           | **SELLER**         | Create a product (201)                               |
| PUT    | `/products/:id`                       | **SELLER** (owner) | Update own product                                   |
| DELETE | `/products/:id`                       | **SELLER** (owner) | Delete own product (204)                             |
| POST   | `/products/:id/images`                | **SELLER** (owner) | Upload one or more images (multipart `images`) (201) |
| PATCH  | `/products/:id/images/reorder`        | **SELLER** (owner) | Reorder images (`{ imageIds: [...] }`)               |
| PATCH  | `/products/:id/images/:imageId/cover` | **SELLER** (owner) | Set the cover image                                  |
| DELETE | `/products/:id/images/:imageId`       | **SELLER** (owner) | Delete an image                                      |
| GET    | `/uploads/:key`                       | public             | Serves an uploaded image file                        |
| GET    | `/categories`                         | public             | List categories `[{ id, name }]`                     |
| GET    | `/cart`                               | authenticated      | Get the current user's cart                          |
| POST   | `/cart/items`                         | authenticated      | Add an item to the cart (201)                        |
| PATCH  | `/cart/items/:productId`              | authenticated      | Change quantity (`0` removes the item)               |
| POST   | `/orders`                             | authenticated      | Checkout: place an order from the cart (201)         |
| GET    | `/orders`                             | authenticated      | List the caller's own orders                         |

Ownership (a seller may only modify their own products) and "buyers see only
their own orders" are enforced inside the use-cases, not in the controllers.

### Error → HTTP status mapping

Domain errors are translated centrally by the `errorHandler` middleware:

| Error                                                                                  | Status |
| -------------------------------------------------------------------------------------- | ------ |
| `ValidationError` / Zod `ZodError`                                                     | 400    |
| `UnauthorizedError` / `InvalidCredentialsError`                                        | 401    |
| `ForbiddenError`                                                                       | 403    |
| `ProductNotFoundError` / `ProductImageNotFoundError`                                   | 404    |
| `OutOfStockError` / `EmptyCartError` / `EmailAlreadyInUseError` / `TooManyImagesError` | 409    |
| `FileTooLargeError`                                                                    | 413    |
| anything else (unexpected)                                                             | 500    |

Error responses have the shape `{ "error": string, "message": string }`, with an
extra `details: [{ path, message }]` array for validation failures.

## Image uploads

Sellers attach photos to their products (multiple per product, one cover).
Files are stored on **local disk** through a `FileStorage` port in the
application layer — the domain and use-cases never touch the filesystem or
`multer`, so the backing store can later be swapped for S3/MinIO by writing a new
adapter against the same port (no domain/application changes).

- **Rules** (enforced server-side, re-checked in the browser for fast feedback):
  up to **8 images** per product, types **JPEG/PNG/WebP**, max **5 MB** each.
  Exactly one cover; deleting the cover promotes the next image.
- **Where files live:** `UPLOADS_DIR` (default `apps/api/uploads`, gitignored).
  They are served read-only under `GET /uploads/:key`. Uploaded image urls are
  app-relative; the web client resolves them against `VITE_API_URL`.
- **Persistence in Docker:** the `api` service mounts the `marketplace-uploads`
  named volume at `UPLOADS_DIR`, so uploads survive container restarts. Multipart
  parsing uses `multer` (memory storage) in the controller layer only.

## Project plan

The project was built in phases (infrastructure → data model → domain+tests →
REST API → frontend → polish). The full plan is in
[`PROJECT_PLAN.md`](PROJECT_PLAN.md).
