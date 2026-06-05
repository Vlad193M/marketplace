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
