import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_SIZE_BYTES,
  isAllowedImageMimeType,
} from '@marketplace/shared';
import { FileTooLargeError } from '../errors/FileTooLargeError.js';
import { ValidationError } from '../errors/ValidationError.js';
import { generateId } from '../support/id.js';

export interface ProductImageProps {
  id: string;
  productId: string;
  /** Opaque key the storage adapter uses to locate/delete the underlying file. */
  storageKey: string;
  /** Public URL the client renders. */
  url: string;
  /** 0-based ordering within the product's gallery. */
  position: number;
  isCover: boolean;
}

/** File metadata the domain validates before a file is ever persisted. The
 * domain never touches the file bytes itself — that is the infrastructure's job
 * (FileStorage). */
export interface ImageFileMeta {
  mimeType: string;
  /** Size in bytes. */
  size: number;
}

/**
 * A single image belonging to a product. The "exactly one cover" and ordering
 * invariants are enforced at the use-case level (which sees the whole
 * collection); this entity guards the per-image invariants.
 */
export class ProductImage {
  private constructor(private readonly props: ProductImageProps) {}

  static create(input: {
    productId: string;
    storageKey: string;
    url: string;
    position: number;
    isCover?: boolean;
    id?: string;
  }): ProductImage {
    assertValidPosition(input.position);
    return new ProductImage({
      id: input.id ?? generateId(),
      productId: input.productId,
      storageKey: input.storageKey,
      url: input.url,
      position: input.position,
      isCover: input.isCover ?? false,
    });
  }

  /** Rehydrates an image from persisted data (invariants assumed already met). */
  static fromPersistence(props: ProductImageProps): ProductImage {
    return new ProductImage({ ...props });
  }

  get id(): string {
    return this.props.id;
  }

  get productId(): string {
    return this.props.productId;
  }

  get storageKey(): string {
    return this.props.storageKey;
  }

  get url(): string {
    return this.props.url;
  }

  get position(): number {
    return this.props.position;
  }

  get isCover(): boolean {
    return this.props.isCover;
  }

  /** Marks (or clears) this image as the product's cover. */
  setCover(isCover: boolean): void {
    this.props.isCover = isCover;
  }

  /** Moves this image to a new 0-based position. */
  moveTo(position: number): void {
    assertValidPosition(position);
    this.props.position = position;
  }
}

function assertValidPosition(position: number): void {
  if (!Number.isInteger(position) || position < 0) {
    throw new ValidationError('Image position must be a non-negative integer');
  }
}

/**
 * Domain rule: an uploaded file must be an allowed image type and within the
 * size limit. Throws before any bytes are written to storage.
 * @throws ValidationError for an unsupported MIME type (→ 400).
 * @throws FileTooLargeError when the file exceeds the size limit (→ 413).
 */
export function assertValidImageUpload(file: ImageFileMeta): void {
  if (!isAllowedImageMimeType(file.mimeType)) {
    throw new ValidationError(
      `Unsupported image type "${file.mimeType}". Allowed types: ${ALLOWED_IMAGE_MIME_TYPES.join(', ')}`,
    );
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    throw new FileTooLargeError(
      `Image is too large (${file.size} bytes). Maximum allowed is ${MAX_IMAGE_SIZE_BYTES} bytes`,
    );
  }
}
