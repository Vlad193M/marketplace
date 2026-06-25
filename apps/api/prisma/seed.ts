// Database seed — Phase 1.
// Idempotent (re-runnable): users/categories are upserted by their unique
// fields, products by a stable explicit id. Passwords are bcrypt-hashed so the
// seeded accounts can actually log in once auth lands (Phase 3).
import { access, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import bcryptjs from 'bcryptjs';
import { prisma } from '../src/infrastructure/prisma.js';

// Same plaintext password for every seeded account (local/dev only).
const SEED_PASSWORD = 'Password123!';

// Curated, hand-verified Unsplash photos that actually depict each product
// (cover first). Downloaded into the uploads dir as real files at seed time, so
// the catalog shows on-topic images and the running app serves them from disk
// (no external dependency after seeding).
const SEED_PRODUCT_PHOTOS: Record<string, string[]> = {
  'seed-product-headphones': ['1505740420928-5e560c06d30e', '1583394838336-acd977736f90'],
  'seed-product-keyboard': ['1618384887929-16ec33fab9ef', '1587829741301-dc798b83add3'],
  'seed-product-charger': ['1600490722773-35753aea6332', '1615526675159-e248c3021d3f'],
  'seed-product-clean-architecture': ['1512820790803-83ca734da794', '1544716278-ca5e3f4abd8c'],
  'seed-product-pragmatic-programmer': ['1544716278-ca5e3f4abd8c', '1512820790803-83ca734da794'],
  'seed-product-water-bottle': ['1602143407151-7111542de6e8'],
  'seed-product-yoga-mat': ['1601925260368-ae2f83cf8b7f', '1518611012118-696072aa579a'],
  'seed-product-building-blocks': ['1596461404969-9ae70f2830c1', '1560859251-d563a49c5e4a'],
};

async function fileExists(filePath: string): Promise<boolean> {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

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

  // --- Product images -------------------------------------------------------
  // Download each product's curated photos (see SEED_PRODUCT_PHOTOS) into the
  // uploads dir as real files, then point ProductImage rows at the served
  // /uploads/<key> path. Idempotent: files are only fetched if missing, rows are
  // upserted by a stable id, and stale rows (from a previous photo set) are
  // pruned. The first photo of each product is the cover.
  const uploadsDir = path.resolve(process.env.UPLOADS_DIR ?? 'uploads');
  await mkdir(uploadsDir, { recursive: true });

  let imageCount = 0;
  for (const product of products) {
    const photoIds = SEED_PRODUCT_PHOTOS[product.id] ?? [];
    const keepIds: string[] = [];

    for (let n = 0; n < photoIds.length; n++) {
      const fileName = `seed-${product.id}-${n}.jpg`;
      const filePath = path.join(uploadsDir, fileName);
      if (!(await fileExists(filePath))) {
        const source = `https://images.unsplash.com/photo-${photoIds[n]}?w=800&h=800&fit=crop&q=80`;
        const response = await fetch(source);
        if (!response.ok) {
          throw new Error(`Failed to download seed photo ${photoIds[n]}: HTTP ${response.status}`);
        }
        await writeFile(filePath, Buffer.from(await response.arrayBuffer()));
      }

      const rowId = `${product.id}-img-${n}`;
      keepIds.push(rowId);
      const data = {
        storageKey: fileName,
        url: `/uploads/${fileName}`,
        position: n,
        isCover: n === 0,
      };
      await prisma.productImage.upsert({
        where: { id: rowId },
        update: data,
        create: { id: rowId, productId: product.id, ...data },
      });
      imageCount++;
    }

    // Remove any leftover rows from a previous (larger) photo set.
    await prisma.productImage.deleteMany({
      where: { productId: product.id, id: { notIn: keepIds } },
    });
  }

  console.log(
    `Seed complete: ${categoryNames.length} categories, 3 users, ${products.length} products, ${imageCount} images.`,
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
