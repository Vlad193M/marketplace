// Database seed — Phase 1.
// Idempotent (re-runnable): users/categories are upserted by their unique
// fields, products by a stable explicit id. Passwords are bcrypt-hashed so the
// seeded accounts can actually log in once auth lands (Phase 3).
import bcryptjs from 'bcryptjs';
import { prisma } from '../src/infrastructure/prisma.js';

// Same plaintext password for every seeded account (local/dev only).
const SEED_PASSWORD = 'Password123!';

async function main(): Promise<void> {
  const passwordHash = await bcryptjs.hash(SEED_PASSWORD, 10);

  // --- Categories -----------------------------------------------------------
  const categoryNames = ['Electronics', 'Books', 'Home & Kitchen', 'Sports', 'Toys'];
  const categories = Object.fromEntries(
    await Promise.all(
      categoryNames.map(async (name) => {
        const category = await prisma.category.upsert({
          where: { name },
          update: {},
          create: { name },
        });
        return [name, category] as const;
      }),
    ),
  );

  // --- Users ----------------------------------------------------------------
  const alice = await prisma.user.upsert({
    where: { email: 'alice.seller@marketplace.test' },
    update: {},
    create: {
      email: 'alice.seller@marketplace.test',
      name: 'Alice Seller',
      password: passwordHash,
      role: 'SELLER',
    },
  });

  const bob = await prisma.user.upsert({
    where: { email: 'bob.seller@marketplace.test' },
    update: {},
    create: {
      email: 'bob.seller@marketplace.test',
      name: 'Bob Seller',
      password: passwordHash,
      role: 'SELLER',
    },
  });

  await prisma.user.upsert({
    where: { email: 'charlie.buyer@marketplace.test' },
    update: {},
    create: {
      email: 'charlie.buyer@marketplace.test',
      name: 'Charlie Buyer',
      password: passwordHash,
      role: 'BUYER',
    },
  });

  // --- Products -------------------------------------------------------------
  // Stable ids keep the seed idempotent (upsert by id), since Product has no
  // natural unique column. Prices are Int cents (e.g. 7999 = $79.99).
  const products = [
    {
      id: 'seed-product-headphones',
      title: 'Wireless Headphones',
      description: 'Over-ear Bluetooth headphones with active noise cancellation.',
      priceCents: 7999,
      stock: 25,
      sellerId: alice.id,
      categoryId: categories['Electronics'].id,
    },
    {
      id: 'seed-product-keyboard',
      title: 'Mechanical Keyboard',
      description: 'Compact 75% mechanical keyboard with hot-swappable switches.',
      priceCents: 12999,
      stock: 15,
      sellerId: alice.id,
      categoryId: categories['Electronics'].id,
    },
    {
      id: 'seed-product-charger',
      title: 'USB-C Fast Charger',
      description: '65W GaN USB-C wall charger with two ports.',
      priceCents: 2499,
      stock: 100,
      sellerId: bob.id,
      categoryId: categories['Electronics'].id,
    },
    {
      id: 'seed-product-clean-architecture',
      title: 'Clean Architecture',
      description: "Robert C. Martin's guide to software structure and design.",
      priceCents: 3599,
      stock: 40,
      sellerId: bob.id,
      categoryId: categories['Books'].id,
    },
    {
      id: 'seed-product-pragmatic-programmer',
      title: 'The Pragmatic Programmer',
      description: 'Classic book on practical software craftsmanship.',
      priceCents: 4299,
      stock: 30,
      sellerId: alice.id,
      categoryId: categories['Books'].id,
    },
    {
      id: 'seed-product-water-bottle',
      title: 'Stainless Steel Water Bottle',
      description: 'Insulated 750ml bottle that keeps drinks cold for 24 hours.',
      priceCents: 1899,
      stock: 60,
      sellerId: bob.id,
      categoryId: categories['Home & Kitchen'].id,
    },
    {
      id: 'seed-product-yoga-mat',
      title: 'Yoga Mat',
      description: 'Non-slip 6mm exercise mat with carrying strap.',
      priceCents: 2999,
      stock: 50,
      sellerId: alice.id,
      categoryId: categories['Sports'].id,
    },
    {
      id: 'seed-product-building-blocks',
      title: 'Wooden Building Blocks',
      description: 'Set of 100 natural wooden blocks for creative play.',
      priceCents: 2299,
      stock: 35,
      sellerId: bob.id,
      categoryId: categories['Toys'].id,
    },
  ];

  for (const product of products) {
    const { id, ...data } = product;
    await prisma.product.upsert({
      where: { id },
      update: data,
      create: product,
    });
  }

  console.log(
    `Seed complete: ${categoryNames.length} categories, 3 users, ${products.length} products.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
