# План проєкту: Маркетплейс (Fullstack)

> Документ для виконання через **Claude Code** по фазах. Кожна фаза — окрема ітерація: даєш агенту фазу, він робить, ти перевіряєш acceptance criteria, комітиш, переходиш далі.

## 1. Що будуємо

Мінімальний, але «справжній» маркетплейс: кілька продавців виставляють товари, покупці кладуть у кошик і оформлюють замовлення. Це краще за звичайний CRUD, бо тут є реальна бізнес-логіка, яку є сенс тестувати (розрахунок кошика, перевірка наявності, зняття стоку, права доступу).

**Ролі:** `BUYER` (покупець), `SELLER` (продавець), `ADMIN` (адмін).

**Основні сценарії:**

- Реєстрація/логін, ролі.
- Продавець: створює/редагує/видаляє свої товари, бачить замовлення на свої товари.
- Покупець: переглядає каталог, фільтрує, кладе в кошик, оформлює замовлення, бачить історію.
- Бізнес-правила: не можна купити більше, ніж є на складі; ціна фіксується на момент замовлення; продавець редагує тільки свої товари.

## 2. Технологічний стек

| Шар       | Технологія                                                      |
| --------- | --------------------------------------------------------------- |
| Монорепо  | pnpm workspaces (+ опційно Turborepo для кешу тасок)            |
| Frontend  | React + Vite + TypeScript, React Router, TanStack Query, Axios  |
| Backend   | Node.js + Express + TypeScript                                  |
| ORM       | Prisma                                                          |
| БД        | PostgreSQL у Docker (docker-compose)                            |
| Валідація | Zod                                                             |
| Auth      | JWT (access token) + bcrypt                                     |
| Тести     | Vitest (юніт — бізнес-логіка), Supertest (кілька інтеграційних) |
| Якість    | ESLint + Prettier                                               |

> Чому Vitest, а не Jest: швидший, нативна підтримка TS/ESM, менше конфігу. Для практики — оптимально.
> Чому pnpm: жорсткі workspace-залежності (фронт не може випадково імпортувати щось із бекенду), економний node_modules через симлінки, зручні фільтри `--filter`.

## 3. Архітектура (помірна clean architecture)

Бекенд ділимо на 4 шари. Головне правило: **залежності спрямовані всередину** — зовнішні шари знають про внутрішні, але не навпаки. Це те, що робить бізнес-логіку тестованою без БД.

```
interfaces (Express)  ->  application (use-cases)  ->  domain (сутності, правила)
        |                          |
        +------ infrastructure (Prisma-репозиторії) -- реалізує інтерфейси з application
```

- **domain/** — сутності та чисті бізнес-правила. Жодних імпортів Express/Prisma. Наприклад, `Cart` вміє рахувати суму, `Order` валідує наявність товару.
- **application/** — use-cases (сценарії). Оркеструють domain + звертаються до репозиторіїв **через інтерфейси**. Наприклад `CreateOrderUseCase`.
- **infrastructure/** — реалізації репозиторіїв через Prisma, конфіг БД, хешування паролів, JWT.
- **interfaces/** — Express: контролери, роути, middleware, обробка помилок. Тонкий шар: дістав з запиту → викликав use-case → повернув відповідь.

Ключ до тестованості — **патерн репозиторій**: інтерфейс (`IProductRepository`) живе в application, Prisma-реалізація — в infrastructure. У тестах підставляємо in-memory реалізацію, БД не потрібна.

## 4. Структура папок (pnpm monorepo)

Класична розкладка `apps/` (застосунки) + `packages/` (спільний код). Ключова перевага монорепо тут — пакет `shared` зі схемами Zod і типами, який ділять і API, і веб: один источник правди, нема розсинхрону контракту між фронтом і бекендом.

```
marketplace/
├── pnpm-workspace.yaml         # перелік воркспейсів
├── package.json                # root: скрипти через -r / --filter, devDeps спільні
├── tsconfig.base.json          # базовий tsconfig, від якого extends-яться пакети
├── docker-compose.yml          # postgres
├── CLAUDE.md
├── README.md
├── apps/
│   ├── api/                    # бекенд (Express)
│   │   ├── prisma/
│   │   │   ├── schema.prisma
│   │   │   └── seed.ts
│   │   ├── src/
│   │   │   ├── domain/
│   │   │   │   ├── entities/        # Product, Cart, Order, User
│   │   │   │   └── errors/          # DomainError, OutOfStockError ...
│   │   │   ├── application/
│   │   │   │   ├── use-cases/       # CreateOrder, AddToCart ...
│   │   │   │   └── ports/           # IProductRepository ...
│   │   │   ├── infrastructure/
│   │   │   │   ├── repositories/    # PrismaProductRepository ...
│   │   │   │   ├── auth/            # jwt, bcrypt
│   │   │   │   └── prisma.ts
│   │   │   ├── interfaces/http/
│   │   │   │   ├── controllers/
│   │   │   │   ├── routes/
│   │   │   │   ├── middleware/      # auth, error-handler, validate
│   │   │   │   └── server.ts
│   │   │   └── index.ts
│   │   ├── tests/
│   │   │   ├── unit/                # бізнес-логіка (domain + use-cases)
│   │   │   │   └── in-memory/       # in-memory репозиторії
│   │   │   └── integration/         # supertest
│   │   ├── vitest.config.ts
│   │   └── package.json            # "name": "@marketplace/api"
│   └── web/                        # фронтенд (React + Vite)
│       ├── src/
│       │   ├── api/                 # axios client + хуки TanStack Query
│       │   ├── components/
│       │   ├── pages/               # Login, Catalog, Product, Cart, Checkout, Orders, SellerDashboard
│       │   ├── context/             # AuthContext
│       │   └── App.tsx
│       └── package.json            # "name": "@marketplace/web"
└── packages/
    └── shared/                     # "name": "@marketplace/shared"
        ├── src/
        │   ├── schemas/             # Zod: createProduct, register, addToCart ...
        │   ├── types/               # типи, інферені з Zod (z.infer)
        │   └── index.ts
        └── package.json
```

**Як працює `shared`:** у ньому лежать Zod-схеми (напр. `createProductSchema`) і виведені з них типи (`type CreateProductInput = z.infer<...>`). Бекенд імпортує схему в `validate`-middleware, фронт — ту саму схему для валідації форм і тип для пропсів. Залежність прописується як `"@marketplace/shared": "workspace:*"`.

> `pnpm-workspace.yaml` містить просто:
>
> ```yaml
> packages:
>   - 'apps/*'
>   - 'packages/*'
> ```

## 5. Модель даних (ескіз Prisma schema)

```prisma
model User {
  id        String   @id @default(cuid())
  email     String   @unique
  password  String
  name      String
  role      Role     @default(BUYER)
  products  Product[]            // when role = SELLER
  orders    Order[]
  cart      Cart?
  createdAt DateTime @default(now())
}

enum Role { BUYER SELLER ADMIN }

model Category {
  id       String    @id @default(cuid())
  name     String    @unique
  products Product[]
}

model Product {
  id          String   @id @default(cuid())
  title       String
  description String
  priceCents  Int                  // store money as Int (cents), never Float
  stock       Int
  sellerId    String
  seller      User     @relation(fields: [sellerId], references: [id])
  categoryId  String
  category    Category @relation(fields: [categoryId], references: [id])
  orderItems  OrderItem[]
  cartItems   CartItem[]
  createdAt   DateTime @default(now())
}

model Cart {
  id     String     @id @default(cuid())
  userId String     @unique
  user   User       @relation(fields: [userId], references: [id])
  items  CartItem[]
}

model CartItem {
  id        String  @id @default(cuid())
  cartId    String
  cart      Cart    @relation(fields: [cartId], references: [id])
  productId String
  product   Product @relation(fields: [productId], references: [id])
  quantity  Int
  @@unique([cartId, productId])
}

model Order {
  id          String      @id @default(cuid())
  buyerId     String
  buyer       User        @relation(fields: [buyerId], references: [id])
  status      OrderStatus @default(PENDING)
  totalCents  Int                  // snapshot of total at purchase time
  items       OrderItem[]
  createdAt   DateTime    @default(now())
}

enum OrderStatus { PENDING PAID SHIPPED CANCELLED }

model OrderItem {
  id            String  @id @default(cuid())
  orderId       String
  order         Order   @relation(fields: [orderId], references: [id])
  productId     String
  product       Product @relation(fields: [productId], references: [id])
  quantity      Int
  unitPriceCents Int                // snapshot of unit price at purchase time
}
```

> Важливо: ціни — в `Int` (копійки), не `Float`, щоб уникнути помилок округлення. Це гарний момент згадати у звіті з практики.

## 6. Бізнес-логіка для покриття тестами

Це серце проєкту. Саме ці правила тестуємо юніт-тестами (без БД, на in-memory репозиторіях):

1. **Розрахунок кошика** — сума по позиціях, зміна кількості, видалення позиції, порожній кошик = 0.
2. **Перевірка наявності** — не можна додати/замовити більше, ніж `stock`; помилка `OutOfStockError`.
3. **Створення замовлення** — кошик не порожній; усі товари ще є в наявності; ціна фіксується (snapshot); сток зменшується; кошик очищується; сума рахується правильно.
4. **Права доступу** — продавець редагує/видаляє тільки свої товари (інакше `ForbiddenError`); покупець бачить тільки свої замовлення.
5. **Створення товару** — валідні ціна (> 0) і сток (>= 0); тільки роль SELLER.

Мета — **80%+ покриття на шарах domain + application** (саме там логіка). interfaces/infrastructure глибоко покривати не треба.

## 7. Приклад: use-case + тест (патерн для решти)

Дай цей приклад агенту як еталон стилю.

```typescript
// application/ports/IProductRepository.ts
export interface IProductRepository {
  findById(id: string): Promise<Product | null>;
  save(product: Product): Promise<void>;
}

// application/use-cases/CreateOrder.ts
export class CreateOrderUseCase {
  constructor(
    private products: IProductRepository,
    private orders: IOrderRepository,
    private carts: ICartRepository,
  ) {}

  async execute(buyerId: string): Promise<Order> {
    const cart = await this.carts.findByUser(buyerId);
    if (!cart || cart.items.length === 0) throw new EmptyCartError();

    const orderItems = [];
    for (const item of cart.items) {
      const product = await this.products.findById(item.productId);
      if (!product) throw new ProductNotFoundError(item.productId);
      if (product.stock < item.quantity) throw new OutOfStockError(product.id);
      product.decreaseStock(item.quantity); // domain method
      orderItems.push(OrderItem.create(product, item.quantity)); // snapshots unitPriceCents
      await this.products.save(product);
    }
    const order = Order.create(buyerId, orderItems); // computes totalCents
    await this.orders.save(order);
    await this.carts.clear(buyerId);
    return order;
  }
}
```

```typescript
// tests/unit/create-order.test.ts
import { describe, it, expect, beforeEach } from 'vitest';

describe('CreateOrderUseCase', () => {
  let products, orders, carts, useCase;
  beforeEach(() => {
    products = new InMemoryProductRepository();
    orders = new InMemoryOrderRepository();
    carts = new InMemoryCartRepository();
    useCase = new CreateOrderUseCase(products, orders, carts);
  });

  it('throws when the cart is empty', async () => {
    await expect(useCase.execute('buyer-1')).rejects.toThrow(EmptyCartError);
  });

  it('throws OutOfStock when stock is insufficient', async () => {
    products.seed({ id: 'p1', stock: 1, priceCents: 1000 });
    carts.seed('buyer-1', [{ productId: 'p1', quantity: 5 }]);
    await expect(useCase.execute('buyer-1')).rejects.toThrow(OutOfStockError);
  });

  it('snapshots price and decreases stock on success', async () => {
    products.seed({ id: 'p1', stock: 10, priceCents: 1000 });
    carts.seed('buyer-1', [{ productId: 'p1', quantity: 2 }]);
    const order = await useCase.execute('buyer-1');
    expect(order.totalCents).toBe(2000);
    expect((await products.findById('p1')).stock).toBe(8);
  });
});
```

## 8. Фази виконання

### Фаза 0 — Інфраструктура та скелет

**Мета:** pnpm-монорепо, Docker з Postgres, Prisma підключена, обидва застосунки стартують.

- Ініціалізувати pnpm-воркспейс: `pnpm-workspace.yaml`, root `package.json`, `tsconfig.base.json`.
- Створити воркспейси: `apps/api`, `apps/web`, `packages/shared` (кожен зі своїм `package.json` і `name` у форматі `@marketplace/*`).
- Підключити `shared` як `workspace:*` у `api` та `web`; покласти в нього одну тестову Zod-схему, переконатись, що імпорт працює.
- `docker-compose.yml` з postgres (+ том, healthcheck, `.env` з `DATABASE_URL`).
- TypeScript, ESLint, Prettier, Vitest конфіг (спільні devDeps у корені).
- `prisma init` в `apps/api`, перевірити підключення (`prisma db push` на порожній схемі).
- Express «hello world» + Vite-стартер піднімаються.

**Acceptance:** `pnpm install` з кореня ставить усе; `docker compose up -d` піднімає БД; `pnpm --filter @marketplace/api dev` і `pnpm --filter @marketplace/web dev` працюють; `web` успішно імпортує тип зі `shared`; `prisma studio` відкривається.

### Фаза 1 — Модель даних

**Мета:** схема, міграції, сід.

- Заповнити `schema.prisma` (розділ 5).
- `prisma migrate dev --name init`.
- `seed.ts`: кілька категорій, 2 продавці, 5–10 товарів, 1 покупець.

**Acceptance:** міграція проходить; `prisma db seed` наповнює БД; видно дані в Prisma Studio.

### Фаза 2 — Domain + Application + ТЕСТИ

**Мета:** уся бізнес-логіка + юніт-тести (БД не потрібна).

- Сутності `domain/`: `Product`, `Cart`, `Order`, `OrderItem`, `User` з методами (`decreaseStock`, розрахунки).
- Помилки домену в `domain/errors/`.
- Інтерфейси репозиторіїв у `application/ports/`.
- Use-cases: `RegisterUser`, `CreateProduct`, `UpdateProduct` (перевірка власника), `AddToCart`, `UpdateCartItem`, `CreateOrder`, `ListProducts`, `GetMyOrders`.
- In-memory репозиторії в `tests/unit/in-memory/`.
- Тести на ВСІ правила з розділу 6.
- У `packages/shared`: Zod-схеми вхідних даних (`registerSchema`, `createProductSchema`, `addToCartSchema`...) + виведені типи. Use-cases приймають уже типізований інпут зі `shared`.

**Acceptance:** `pnpm --filter @marketplace/api test` зелений; покриття domain+application ≥ 80% (`vitest --coverage`).

### Фаза 3 — Infrastructure + API

**Мета:** Prisma-реалізації репозиторіїв і HTTP-шар.

- `PrismaXxxRepository` для кожного інтерфейсу.
- JWT + bcrypt в `infrastructure/auth/`.
- Контролери (тонкі) + роути.
- Middleware: `authenticate`, `requireRole`, `validate(zodSchema)` (схеми беруться зі `@marketplace/shared`), глобальний `errorHandler` (мапить DomainError → HTTP-коди).
- Ендпойнти: `/auth/register`, `/auth/login`, `/products` (GET/POST/PUT/DELETE), `/cart`, `/orders`.
- 3–5 інтеграційних тестів (Supertest) на головні флоу.

**Acceptance:** ручний прохід через REST (Postman/Thunder) працює; інтеграційні тести зелені; помилки домену повертають коректні статуси (404/403/409/400).

### Фаза 4 — Frontend

**Мета:** робочий UI під усі сценарії.

- `AuthContext` + захищені роути.
- Axios-клієнт з токеном; хуки TanStack Query; типи запитів/відповідей і валідація форм — зі `@marketplace/shared`.
- Сторінки: Login/Register, Каталог (з фільтром за категорією), Товар, Кошик, Checkout, Мої замовлення, Кабінет продавця (CRUD товарів).
- Обробка станів: loading / error / empty.

**Acceptance:** повний шлях покупця (логін → каталог → кошик → замовлення) і продавця (логін → створити товар → побачити в каталозі) проходить у браузері.

### Фаза 5 — Поліш і документація

- `README.md`: як запустити (docker + міграції + seed + dev), опис архітектури, скріншоти.
- Перевірити lint/format на обох частинах.
- Прогнати всі тести, зафіксувати coverage.
- (Опційно) короткий розділ «архітектурні рішення» — стане в нагоді для захисту практики.

**Acceptance:** проєкт піднімається з нуля за README; усі тести зелені.

## 9. Як вести роботу в Claude Code

1. Створи порожню папку, поклади туди `CLAUDE.md` (окремий файл) і `PROJECT_PLAN.md`.
2. Запусти `claude` у цій папці, виконай `/init` — він проіндексує проєкт.
3. Працюй **по одній фазі за раз**. Промпт типу:
   > «Виконай Фазу 2 з PROJECT_PLAN.md. Дотримуйся архітектури з CLAUDE.md. Спочатку покажи план файлів, потім реалізуй, в кінці прогони тести.»
4. Після кожної фази: перевір acceptance criteria, зроби `git commit`. Так легко відкотитись, якщо щось піде не так.
5. Проси агента **спершу писати тести бізнес-логіки, потім реалізацію** (Фаза 2) — це і дисциплінує, і виглядає добре на захисті.
6. Якщо контекст «попливе» — нагадуй: «звірся з CLAUDE.md, не тягни Prisma в domain-шар».

## 10. На що звернути увагу (часті помилки)

- **Увесь код англійською.** Назви, коментарі, описи тестів, повідомлення помилок, commit-меседжі — англійською. Українською — лише документи плану і, за потреби, UI-тексти для користувача.
- **Не тягнути Prisma/Express у domain.** Якщо в `domain/` з'явився `import { PrismaClient }` — архітектура зламана.
- **Ціни в Int (копійки).** Ніяких Float для грошей.
- **Snapshot ціни в OrderItem.** Замовлення не повинно «їздити» за зміною ціни товару.
- **Транзакції.** Створення замовлення (зняття стоку + запис ордера) — в одній Prisma-транзакції, щоб не лишити неконсистентний стан.
- **Не over-engineer.** Рівень «помірний»: інтерфейси + шари + тести логіки. DDD з агрегатами і доменними подіями тут зайвий.
