import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';
import type { PrismaClient } from '../../src/generated/prisma/client.js';
import { createTestContext, resetDb, seedCategory } from './helpers.js';

let app: Express;
let prisma: PrismaClient;
let categoryId: string;

beforeAll(() => {
  ({ app, prisma } = createTestContext());
});

beforeEach(async () => {
  await resetDb(prisma);
  categoryId = await seedCategory(prisma);
});

afterAll(async () => {
  await prisma.$disconnect();
});

// --- helpers ---------------------------------------------------------------

async function register(role: 'BUYER' | 'SELLER', email: string): Promise<string> {
  const res = await request(app)
    .post('/auth/register')
    .send({ email, password: 'password123', name: `${role} user`, role });
  expect(res.status).toBe(201);
  return res.body.token as string;
}

function auth(token: string): string {
  return `Bearer ${token}`;
}

async function createProduct(
  token: string,
  overrides: Partial<{ title: string; priceCents: number; stock: number }> = {},
): Promise<string> {
  const res = await request(app)
    .post('/products')
    .set('Authorization', auth(token))
    .send({
      title: overrides.title ?? 'Test Product',
      description: 'A product created in an integration test',
      priceCents: overrides.priceCents ?? 1000,
      stock: overrides.stock ?? 10,
      categoryId,
    });
  expect(res.status).toBe(201);
  return res.body.id as string;
}

// --- tests -----------------------------------------------------------------

describe('Auth', () => {
  it('register then login both return a token', async () => {
    const registerRes = await request(app)
      .post('/auth/register')
      .send({ email: 'buyer@test.dev', password: 'password123', name: 'Buyer', role: 'BUYER' });
    expect(registerRes.status).toBe(201);
    expect(typeof registerRes.body.token).toBe('string');
    expect(registerRes.body.user).toMatchObject({ email: 'buyer@test.dev', role: 'BUYER' });
    expect(registerRes.body.user.password).toBeUndefined();

    const loginRes = await request(app)
      .post('/auth/login')
      .send({ email: 'buyer@test.dev', password: 'password123' });
    expect(loginRes.status).toBe(200);
    expect(typeof loginRes.body.token).toBe('string');
  });
});

describe('Products', () => {
  it('a product created by a SELLER appears in the public catalog', async () => {
    const sellerToken = await register('SELLER', 'seller@test.dev');
    const productId = await createProduct(sellerToken, { title: 'Wireless Mouse' });

    const listRes = await request(app).get('/products');
    expect(listRes.status).toBe(200);
    expect(listRes.body).toMatchObject({ page: 1, total: 1 });
    const titles = listRes.body.items.map((p: { id: string; title: string }) => p.title);
    expect(titles).toContain('Wireless Mouse');
    expect(listRes.body.items.some((p: { id: string }) => p.id === productId)).toBe(true);
  });

  it('filters the catalog by category', async () => {
    const sellerToken = await register('SELLER', 'seller@test.dev');
    await createProduct(sellerToken, { title: 'In Category' });
    const otherCategoryId = await seedCategory(prisma, 'Books');

    const matchRes = await request(app).get('/products').query({ categoryId });
    expect(matchRes.status).toBe(200);
    expect(matchRes.body.total).toBe(1);
    expect(matchRes.body.items[0].title).toBe('In Category');

    const emptyRes = await request(app).get('/products').query({ categoryId: otherCategoryId });
    expect(emptyRes.body.total).toBe(0);
    expect(emptyRes.body.items).toEqual([]);
  });

  it('searches the catalog by keyword (case-insensitive)', async () => {
    const sellerToken = await register('SELLER', 'seller@test.dev');
    await createProduct(sellerToken, { title: 'Wireless Mouse' });
    await createProduct(sellerToken, { title: 'Mechanical Keyboard' });

    const res = await request(app).get('/products').query({ q: 'wireless' });
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(1);
    expect(res.body.items.map((p: { title: string }) => p.title)).toEqual(['Wireless Mouse']);
  });

  it("updating another seller's product is forbidden (403)", async () => {
    const sellerA = await register('SELLER', 'seller-a@test.dev');
    const sellerB = await register('SELLER', 'seller-b@test.dev');
    const productId = await createProduct(sellerA);

    const res = await request(app)
      .put(`/products/${productId}`)
      .set('Authorization', auth(sellerB))
      .send({ priceCents: 9999 });

    expect(res.status).toBe(403);
  });
});

describe('Product images', () => {
  // A 1x1 transparent PNG, enough for multer to accept and the domain to validate.
  const pngBytes = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
    'base64',
  );

  it('uploads images that then appear on the product and catalog', async () => {
    const sellerToken = await register('SELLER', 'seller@test.dev');
    const productId = await createProduct(sellerToken, { title: 'Walnut Board' });

    const uploadRes = await request(app)
      .post(`/products/${productId}/images`)
      .set('Authorization', auth(sellerToken))
      .attach('images', pngBytes, { filename: 'a.png', contentType: 'image/png' })
      .attach('images', pngBytes, { filename: 'b.png', contentType: 'image/png' });

    expect(uploadRes.status).toBe(201);
    expect(uploadRes.body.images).toHaveLength(2);
    expect(uploadRes.body.images[0].isCover).toBe(true);
    expect(uploadRes.body.coverImageUrl).toBe(uploadRes.body.images[0].url);

    // The cover surfaces in the public catalog response.
    const listRes = await request(app).get('/products');
    const card = listRes.body.items.find((p: { id: string }) => p.id === productId);
    expect(card.coverImageUrl).toBeTruthy();
    expect(card.images).toHaveLength(2);

    // And the file is actually served from the static /uploads route.
    const fileRes = await request(app).get(uploadRes.body.coverImageUrl);
    expect(fileRes.status).toBe(200);
  });

  it('supports the full flow over HTTP: reorder, set cover, then delete', async () => {
    const sellerToken = await register('SELLER', 'seller@test.dev');
    const productId = await createProduct(sellerToken);

    const uploaded = await request(app)
      .post(`/products/${productId}/images`)
      .set('Authorization', auth(sellerToken))
      .attach('images', pngBytes, { filename: 'a.png', contentType: 'image/png' })
      .attach('images', pngBytes, { filename: 'b.png', contentType: 'image/png' })
      .attach('images', pngBytes, { filename: 'c.png', contentType: 'image/png' });
    expect(uploaded.status).toBe(201);
    const [first, second, third] = uploaded.body.images as { id: string }[];

    // Reorder to [c, a, b].
    const reordered = await request(app)
      .patch(`/products/${productId}/images/reorder`)
      .set('Authorization', auth(sellerToken))
      .send({ imageIds: [third.id, first.id, second.id] });
    expect(reordered.status).toBe(200);
    expect(reordered.body.images.map((i: { id: string }) => i.id)).toEqual([
      third.id,
      first.id,
      second.id,
    ]);

    // Make the second image the cover.
    const covered = await request(app)
      .patch(`/products/${productId}/images/${second.id}/cover`)
      .set('Authorization', auth(sellerToken));
    expect(covered.status).toBe(200);
    expect(covered.body.coverImageUrl).toBe(
      covered.body.images.find((i: { id: string }) => i.id === second.id).url,
    );

    // Delete the cover; another image is promoted, keeping exactly one cover.
    const deleted = await request(app)
      .delete(`/products/${productId}/images/${second.id}`)
      .set('Authorization', auth(sellerToken));
    expect(deleted.status).toBe(200);
    expect(deleted.body.images).toHaveLength(2);
    expect(deleted.body.images.filter((i: { isCover: boolean }) => i.isCover)).toHaveLength(1);
    expect(deleted.body.coverImageUrl).toBeTruthy();
  });

  it("a non-owner cannot upload images to someone else's product (403)", async () => {
    const sellerA = await register('SELLER', 'seller-a@test.dev');
    const sellerB = await register('SELLER', 'seller-b@test.dev');
    const productId = await createProduct(sellerA);

    const res = await request(app)
      .post(`/products/${productId}/images`)
      .set('Authorization', auth(sellerB))
      .attach('images', pngBytes, { filename: 'a.png', contentType: 'image/png' });

    expect(res.status).toBe(403);
  });
});

describe('Checkout', () => {
  it('places an order: stock decreases and the price is snapshotted', async () => {
    const sellerToken = await register('SELLER', 'seller@test.dev');
    const productId = await createProduct(sellerToken, { priceCents: 1500, stock: 5 });
    const buyerToken = await register('BUYER', 'buyer@test.dev');

    const addRes = await request(app)
      .post('/cart/items')
      .set('Authorization', auth(buyerToken))
      .send({ productId, quantity: 2 });
    expect(addRes.status).toBe(201);

    const orderRes = await request(app).post('/orders').set('Authorization', auth(buyerToken));
    expect(orderRes.status).toBe(201);
    expect(orderRes.body.totalCents).toBe(3000);
    expect(orderRes.body.items).toHaveLength(1);
    expect(orderRes.body.items[0]).toMatchObject({
      productId,
      quantity: 2,
      unitPriceCents: 1500, // snapshotted unit price
    });

    // Stock was decremented from 5 to 3.
    const product = await prisma.product.findUnique({ where: { id: productId } });
    expect(product?.stock).toBe(3);

    // Snapshot persists even if the product price later changes.
    await request(app)
      .put(`/products/${productId}`)
      .set('Authorization', auth(sellerToken))
      .send({ priceCents: 9999 });
    const ordersRes = await request(app).get('/orders').set('Authorization', auth(buyerToken));
    expect(ordersRes.status).toBe(200);
    expect(ordersRes.body[0].items[0].unitPriceCents).toBe(1500);
  });

  it('ordering more than the available stock returns 409 and rolls back', async () => {
    const sellerToken = await register('SELLER', 'seller@test.dev');
    const productId = await createProduct(sellerToken, { priceCents: 1000, stock: 2 });
    const buyerToken = await register('BUYER', 'buyer@test.dev');

    // Add the full available stock to the cart...
    const addRes = await request(app)
      .post('/cart/items')
      .set('Authorization', auth(buyerToken))
      .send({ productId, quantity: 2 });
    expect(addRes.status).toBe(201);

    // ...then the seller reduces stock below the cart quantity.
    await request(app)
      .put(`/products/${productId}`)
      .set('Authorization', auth(sellerToken))
      .send({ stock: 1 });

    const orderRes = await request(app).post('/orders').set('Authorization', auth(buyerToken));
    expect(orderRes.status).toBe(409);

    // The transaction rolled back: stock untouched and no order persisted.
    const product = await prisma.product.findUnique({ where: { id: productId } });
    expect(product?.stock).toBe(1);
    const ordersRes = await request(app).get('/orders').set('Authorization', auth(buyerToken));
    expect(ordersRes.body).toHaveLength(0);
  });
});
