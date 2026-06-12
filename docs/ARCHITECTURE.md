# Architecture & design decisions

This document explains _why_ the project is built the way it is. It is meant to
be read alongside the code and to support the practice defense.

## 1. Moderate clean architecture (layers + ports, not full DDD)

The backend is split into four layers with the **dependency rule** pointing
inward:

```
interfaces (Express)  ->  application (use-cases)  ->  domain (entities, rules)
        |                          |
        +------ infrastructure (Prisma) -- implements ports defined in application
```

- **domain/** — pure business entities and rules. No framework imports at all
  (no Express, Prisma, or axios). This is enforceable and was verified: grepping
  `src/domain` and `src/application` for `prisma`/`express` returns nothing.
- **application/** — use-cases that orchestrate the domain and depend on
  repository **interfaces** (`ports/`), never on Prisma directly.
- **infrastructure/** — Prisma repositories, JWT/bcrypt, and the checkout
  transaction. The only layer that imports Prisma.
- **interfaces/** — thin Express controllers/routes/middleware.

**Why moderate, not full DDD?** The goal was a codebase that is clean and
_testable_ without the ceremony that would be overkill here. So we use layers +
the repository pattern, but deliberately **no aggregates, domain events, or
CQRS**. The entities own their invariants (e.g. `Product.decreaseStock`), which
is enough structure to make the rules explicit and unit-testable, without
inventing infrastructure the project doesn't need.

## 2. The repository pattern → unit-testable business rules

Each repository is defined as an interface in `application/ports`
(`IProductRepository`, `ICartRepository`, `IOrderRepository`,
`ICategoryRepository`, `IUserRepository`) and implemented twice:

- `infrastructure/repositories/Prisma*Repository.ts` — the real, Postgres-backed
  implementation used at runtime.
- `tests/unit/in-memory/InMemory*Repository.ts` — a fake, used in unit tests.

Because the use-cases depend only on the **interface**, the unit tests inject
the in-memory fakes and exercise every business rule in milliseconds — no
database, no Express, no network. This is what lets the domain+application
layers reach **~90% statement coverage** while the test suite stays fast and
deterministic. The HTTP/Prisma layers are validated separately by a handful of
Supertest integration tests against a real `test` schema.

This is also the seam that makes the checkout transaction possible without
polluting the inner layers — see §4.

## 3. Domain rules and where each is enforced

| Rule                                                            | Enforced in                                                            |
| --------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Cart total = Σ(unitPrice × quantity); empty cart = 0            | `domain/entities/Cart` + `CartItem` (`lineTotalCents`, `totalCents`)   |
| Cannot add/order more than stock → `OutOfStockError`            | `domain/entities/Product.decreaseStock` / `hasStockFor`                |
| Order requires a non-empty cart → `EmptyCartError`              | `domain/entities/Order.create` + `CreateOrderUseCase`                  |
| Price is snapshotted at purchase time                           | `domain/entities/OrderItem.create` (stores `unitPriceCents`)           |
| Stock decremented, cart cleared, order saved — atomically       | `CreateOrderUseCase` (logic) wrapped by `PrismaCheckout` (transaction) |
| Sellers edit/delete only their own products → `ForbiddenError`  | `UpdateProductUseCase` / `DeleteProductUseCase` (`Product.ownedBy`)    |
| Buyers see only their own orders                                | `GetMyOrdersUseCase` (scoped by `buyerId`)                             |
| Valid price (> 0) and stock (≥ 0); only SELLER creates products | `Product` invariants + `requireRole('SELLER')` middleware              |

Controllers contain **no** business logic — they read the request, call a
use-case, and present the result.

## 4. Notable decisions

### Money as integer cents

All money is stored and transported as `Int` cents (`priceCents`,
`unitPriceCents`, `totalCents`), never `Float`. This avoids binary
floating-point rounding errors (e.g. `0.1 + 0.2`). Formatting to a currency
string happens only at the very edge, in the web UI.

### Price snapshot in `OrderItem`

When an order is placed, the unit price is copied into
`OrderItem.unitPriceCents`. An order must not "move" when a seller later changes
the product's price, so the order total is computed from the snapshot, not from
the live product. The integration test asserts exactly this: after checkout, the
seller changes the price and the historical order is unchanged.

### Checkout transaction (how atomicity is guaranteed)

`CreateOrderUseCase` is written as one linear sequence: load cart → for each
line decrement stock and snapshot price → persist order → clear cart. It has no
early partial commits. The transaction boundary lives entirely in
`infrastructure/transaction/PrismaCheckout`, which opens a
`prisma.$transaction`, builds a fresh set of repositories bound to the
transactional client, and runs the **unchanged** use-case with them. If anything
throws — e.g. `OutOfStockError` because stock dropped between add-to-cart and
checkout — Prisma rolls the whole thing back, leaving no partial stock
decrement, orphan order, or half-cleared cart. The ports and the in-memory test
repos never see a `tx` parameter, so the inner layers stay framework-agnostic.

### Shared Zod schemas as the single source of truth

`packages/shared` (`@marketplace/shared`) holds the **request** Zod schemas
(`registerSchema`, `createProductSchema`, `addToCartSchema`, …) and the
**response** DTO types (`ProductDto`, `CartDto`, `OrderDto`, …). The API uses the
schemas in its `validate` middleware; the web uses the _same_ schemas for form
validation and the _same_ DTO types for typing API responses. There is exactly
one definition of the contract, so the API and the web client cannot drift apart.
pnpm workspace boundaries also guarantee the web can never import from `apps/api`
directly — only through `@marketplace/shared` or HTTP.

### Auth

Stateless JWT access tokens signed with `JWT_SECRET`; passwords hashed with
bcrypt. The token carries the user id and role; `authenticate` middleware loads
the user, and `requireRole` gates seller-only routes. The web stores the token
in `localStorage` and attaches it via an axios interceptor that also handles
`401` by clearing the session and redirecting to login.

## 5. Trade-offs / what I'd do next

Honest list of things deliberately left out to keep scope moderate:

- **Refresh tokens + httpOnly cookies.** A single `localStorage` access token is
  simple but vulnerable to XSS and can't be revoked server-side. Production would
  use short-lived access tokens + rotating refresh tokens in httpOnly cookies.
- **Pagination & search.** `/products` returns the full list; fine for a seeded
  catalog, but real usage needs cursor pagination, sorting, and text search.
- **Payments & order lifecycle.** `OrderStatus` exists (`PENDING`/`PAID`/…) but
  orders are created `PENDING` with no payment integration or state transitions.
- **A dedicated `GET /products/:id`.** The web currently resolves a single
  product from the catalog list; a by-id endpoint would be cleaner and cheaper.
- **Optimistic concurrency on stock.** The checkout transaction prevents
  _inconsistency_, but two simultaneous buyers still serialize on the row; a
  version column or conditional update would make contention explicit.
- **Rate limiting, structured logging, and observability** on the API.
- **Component/E2E tests on the web.** The business logic is well covered on the
  backend; the frontend currently relies on typecheck + manual flow verification.
