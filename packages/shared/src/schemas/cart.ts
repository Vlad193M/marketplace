import { z } from 'zod';

/** Input for adding a product to the cart. Quantity must be a positive integer. */
export const addToCartSchema = z.object({
  productId: z.string().min(1, 'Product is required'),
  quantity: z
    .number()
    .int('Quantity must be an integer')
    .positive('Quantity must be greater than 0'),
});

export type AddToCartInput = z.infer<typeof addToCartSchema>;

/** Input for changing the quantity of an existing cart item. A quantity of 0
 * removes the item from the cart. */
export const updateCartItemSchema = z.object({
  productId: z.string().min(1, 'Product is required'),
  quantity: z.number().int('Quantity must be an integer').min(0, 'Quantity cannot be negative'),
});

export type UpdateCartItemInput = z.infer<typeof updateCartItemSchema>;
