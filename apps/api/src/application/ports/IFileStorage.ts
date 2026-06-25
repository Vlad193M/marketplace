/** A file handed to the storage adapter for persisting. The application passes
 * already-parsed bytes + metadata; it never reads the request or the disk
 * itself. */
export interface FileToStore {
  buffer: Buffer;
  mimeType: string;
  originalName: string;
}

/** The result of persisting a file: an opaque key for later deletion and the
 * public URL the client can render. */
export interface StoredFile {
  storageKey: string;
  url: string;
}

/**
 * Port for binary file storage. The default adapter writes to local disk
 * (LocalDiskStorage), but the port keeps the use-cases storage-agnostic — a new
 * adapter (S3/MinIO) can be dropped in without touching domain/application.
 */
export interface FileStorage {
  save(file: FileToStore): Promise<StoredFile>;
  delete(storageKey: string): Promise<void>;
}
