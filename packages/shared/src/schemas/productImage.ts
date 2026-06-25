import { z } from 'zod';

// Image upload limits. Single source of truth, shared by the API (domain
// enforcement) and the web client (client-side pre-validation). The server is
// always the source of truth; the client checks are a courtesy, not a guarantee.

/** Maximum number of images a single product may have. */
export const MAX_IMAGES_PER_PRODUCT = 8;

/** Maximum size, in bytes, of a single uploaded image (5 MB). */
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

/** MIME types accepted for product images. */
export const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export type AllowedImageMimeType = (typeof ALLOWED_IMAGE_MIME_TYPES)[number];

/** True when `mimeType` is one of the accepted image types. */
export function isAllowedImageMimeType(mimeType: string): mimeType is AllowedImageMimeType {
  return (ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(mimeType);
}

/** Body for PATCH /products/:id/images/reorder — the full ordered list of image
 * ids. The position of each id in the array becomes its new position. */
export const reorderImagesSchema = z.object({
  imageIds: z.array(z.string().min(1)).min(1, 'At least one image id is required'),
});

export type ReorderImagesInput = z.infer<typeof reorderImagesSchema>;
