import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_SIZE_BYTES,
  MAX_IMAGES_PER_PRODUCT,
  isAllowedImageMimeType,
} from '@marketplace/shared';

export { MAX_IMAGES_PER_PRODUCT };

// The API origin the axios client talks to. Uploaded image urls are app-relative
// ("/uploads/<key>"), so they are resolved against this; absolute urls (seed
// data) are returned untouched.
const API_ORIGIN = import.meta.env.VITE_API_URL ?? '';

/** Turns an API image url into an absolute, loadable url. */
export function resolveImageUrl(url: string): string {
  return /^https?:\/\//i.test(url) ? url : `${API_ORIGIN}${url}`;
}

/** Mirrors the server's image rules for instant feedback. The server remains the
 * source of truth; this just avoids a round-trip for obviously invalid files.
 * Returns an error message, or null when the file is acceptable. */
export function validateImageFile(file: File): string | null {
  if (!isAllowedImageMimeType(file.type)) {
    return `${file.name}: unsupported type. Use JPEG, PNG, or WebP.`;
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    const maxMb = Math.round(MAX_IMAGE_SIZE_BYTES / (1024 * 1024));
    return `${file.name}: too large. Each image must be under ${maxMb} MB.`;
  }
  return null;
}

/** The accept attribute for file inputs, derived from the allowed MIME types. */
export const IMAGE_ACCEPT = ALLOWED_IMAGE_MIME_TYPES.join(',');
