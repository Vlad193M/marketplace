import { z } from 'zod';

/**
 * Roles a user can self-register as. ADMIN is intentionally excluded — admins
 * are provisioned out of band, not through the public registration endpoint.
 */
export const registerRoleSchema = z.enum(['BUYER', 'SELLER']);

/** Input for registering a new account. Password is the plaintext; the API
 * hashes it (bcrypt) before it ever reaches a repository. */
export const registerSchema = z.object({
  email: z.email(),
  password: z.string().min(8, 'Password must be at least 8 characters long'),
  name: z.string().min(1, 'Name is required'),
  role: registerRoleSchema.default('BUYER'),
});

export type RegisterInput = z.infer<typeof registerSchema>;
