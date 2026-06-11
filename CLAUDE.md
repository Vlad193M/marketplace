# CLAUDE.md

Контекст проєкту для Claude Code. Звіряйся з цим файлом перед кожною зміною.

## Що це

Fullstack маркетплейс (навчальний проєкт). Кілька продавців виставляють товари, покупці оформлюють замовлення. Детальний план — у `PROJECT_PLAN.md`, працюємо по фазах.

## Стек

- Монорепо: pnpm workspaces. `apps/api` (бекенд), `apps/web` (фронт), `packages/shared` (Zod-схеми + типи).
- Backend: Node + Express + TypeScript, Prisma, PostgreSQL (Docker)
- Frontend: React + Vite + TypeScript, React Router, TanStack Query, Axios
- Валідація: Zod (схеми живуть у `@marketplace/shared`) · Auth: JWT + bcrypt
- Тести: Vitest (юніт), Supertest (інтеграційні)
- Lint/format: ESLint + Prettier

## Архітектура (clean, помірний рівень)

Бекенд — 4 шари, залежності спрямовані ВСЕРЕДИНУ:

`interfaces (Express)` → `application (use-cases)` → `domain (сутності, правила)`
`infrastructure (Prisma)` реалізує інтерфейси (ports) з `application`.

### Залізні правила

- **У `domain/` немає жодних імпортів Express, Prisma, axios.** Тільки чистий TS.
- **У `application/` репозиторії використовуються через інтерфейси** (`ports/`), не через Prisma напряму.
- **Контролери тонкі:** дістав дані з запиту → викликав use-case → повернув відповідь. Жодної бізнес-логіки в контролерах.
- **Prisma тільки в `infrastructure/`.**
- **Помилки домену** (`OutOfStockError`, `ForbiddenError`...) мапляться в HTTP-коди централізованим `errorHandler`.

## Доменні правила (тестувати обов'язково)

1. Кошик: правильна сума, зміна кількості, порожній = 0.
2. Не можна замовити більше, ніж є на складі → `OutOfStockError`.
3. Створення замовлення: кошик не порожній, ціна фіксується (snapshot), сток зменшується, кошик очищується — все в одній транзакції.
4. Продавець редагує тільки свої товари; покупець бачить тільки свої замовлення.

## Конвенції

- **Увесь код — англійською.** Ідентифікатори (змінні, функції, класи, файли), коментарі, рядки в логах, описи тестів (`describe`/`it`), повідомлення помилок, commit-меседжі, README — англійською. Українською лишаються тільки текст у UI для користувача (якщо потрібно) та документи плану.
- Воркспейси: `apps/api`, `apps/web`, `packages/shared`. Імена пакетів — `@marketplace/*`. Залежність між ними — `"workspace:*"`.
- Спільні Zod-схеми і типи — ТІЛЬКИ в `@marketplace/shared`. Не дублювати типи між api і web.
- `web` НЕ імпортує нічого з `apps/api` напряму — тільки через `shared` або HTTP.
- Гроші — `Int` у копійках/центах (`priceCents`), НІКОЛИ не Float.
- `OrderItem` зберігає `unitPriceCents` на момент покупки (snapshot).
- Назви: use-cases — `VerbNounUseCase`; інтерфейси репо — `IXxxRepository`; Prisma-реалізації — `PrismaXxxRepository`.
- Тести спочатку, потім реалізація (для domain/application).

## Команди (з кореня репо)

- Встановлення: `pnpm install`
- БД: `docker compose up -d`
- Міграції: `pnpm --filter @marketplace/api exec prisma migrate dev`
- Сід: `pnpm --filter @marketplace/api exec prisma db seed`
- Тести: `pnpm --filter @marketplace/api test` · покриття: `... test:coverage`
- Dev API: `pnpm --filter @marketplace/api dev`
- Dev Web: `pnpm --filter @marketplace/web dev`
- Усе разом (lint/build по всіх воркспейсах): `pnpm -r <script>`

## Чого НЕ робити

- Не тягнути інфраструктуру в domain/application.
- Не over-engineer: без агрегатів DDD, доменних подій, CQRS. Рівень — шари + інтерфейси + тести логіки.
- Не використовувати Float для грошей.
- Не класти бізнес-логіку в контролери чи React-компоненти.
