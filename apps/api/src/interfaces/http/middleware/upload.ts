import type { RequestHandler } from 'express';
import multer, { MulterError } from 'multer';
import { MAX_IMAGE_SIZE_BYTES, MAX_IMAGES_PER_PRODUCT } from '@marketplace/shared';
import {
  FileTooLargeError,
  TooManyImagesError,
  ValidationError,
} from '../../../domain/errors/index.js';

// Multer parses multipart/form-data into memory; the parsed buffer + metadata
// are handed to the use-case. This is the only place multer is referenced, so
// the application/domain layers stay free of it. The hard limits here are a
// coarse safety net — the domain re-validates type and size as the source of
// truth.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_SIZE_BYTES,
    files: MAX_IMAGES_PER_PRODUCT,
  },
});

/** Parses the `images` multipart field (multiple files) and translates multer's
 * own errors into domain errors so the central errorHandler maps them to the
 * right status codes (413 too large, 409 too many). */
export function uploadProductImages(): RequestHandler {
  const handler = upload.array('images', MAX_IMAGES_PER_PRODUCT);
  return (req, res, next) => {
    handler(req, res, (error: unknown) => {
      if (!error) {
        return next();
      }
      if (error instanceof MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
          return next(
            new FileTooLargeError(`Each image must be at most ${MAX_IMAGE_SIZE_BYTES} bytes`),
          );
        }
        if (error.code === 'LIMIT_FILE_COUNT') {
          return next(
            new TooManyImagesError(`At most ${MAX_IMAGES_PER_PRODUCT} images can be uploaded`),
          );
        }
        return next(new ValidationError(error.message));
      }
      return next(error);
    });
  };
}
