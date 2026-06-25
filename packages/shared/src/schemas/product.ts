import { z } from 'zod';

/** Input for creating a product. Money is an integer number of cents (> 0);
 * stock is a non-negative integer. */
export const createProductSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().min(1, 'Description is required'),
  priceCents: z.number().int('Price must be an integer').positive('Price must be greater than 0'),
  stock: z.number().int('Stock must be an integer').min(0, 'Stock cannot be negative'),
  categoryId: z.string().min(1, 'Category is required'),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;

/** Input for updating a product. Every field is optional — a partial patch. */
export const updateProductSchema = createProductSchema.partial();

export type UpdateProductInput = z.infer<typeof updateProductSchema>;

/** Default number of products per catalog page. Shared so the schema default
 * and the repositories agree on one value. */
export const DEFAULT_PAGE_SIZE = 24;

/** Maximum number of products a single page may request. */
export const MAX_PAGE_SIZE = 100;

/** Sort orders supported by the catalog listing. */
export const productSortSchema = z.enum(['newest', 'priceAsc', 'priceDesc']);

export type ProductSort = z.infer<typeof productSortSchema>;

/** A boolean carried in a query string: only the literal strings "true"/"false"
 * (or real booleans) are accepted. Avoids `z.coerce.boolean`, which maps any
 * non-empty string — including "false" — to `true`. */
const queryBoolean = z.preprocess(
  (value) => (value === 'true' ? true : value === 'false' ? false : value),
  z.boolean(),
);

/**
 * Catalog search / filter / sort / pagination query. Every field is optional;
 * the values arrive as strings from the URL, so numbers and booleans are
 * coerced. Applied as `validateQuery` middleware on `GET /products` and reused
 * by the web client to type the request.
 */
export const productQuerySchema = z
  .object({
    /** Free-text search over title + description (case-insensitive). */
    q: z.string().trim().min(1).optional(),
    categoryId: z.string().min(1).optional(),
    minPriceCents: z.coerce.number().int().min(0).optional(),
    maxPriceCents: z.coerce.number().int().min(0).optional(),
    /** When true, only products with stock > 0 are returned. */
    inStock: queryBoolean.optional(),
    sortBy: productSortSchema.default('newest'),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
  })
  .refine(
    (query) =>
      query.minPriceCents === undefined ||
      query.maxPriceCents === undefined ||
      query.minPriceCents <= query.maxPriceCents,
    { message: 'minPriceCents must not exceed maxPriceCents', path: ['minPriceCents'] },
  );

export type ProductQuery = z.infer<typeof productQuerySchema>;
