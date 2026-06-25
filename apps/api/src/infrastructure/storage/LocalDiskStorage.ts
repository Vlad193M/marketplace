import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { FileStorage, FileToStore, StoredFile } from '../../application/ports/IFileStorage.js';

/** File extension chosen for each accepted MIME type. */
const EXTENSION_BY_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

/**
 * FileStorage adapter that writes to a local directory (backed by a Docker
 * volume in deployment). Files are served back via the `/uploads` static route.
 * The whole filesystem dependency lives here; swapping to S3/MinIO later means a
 * new adapter against the same port, with no domain/application changes.
 */
export class LocalDiskStorage implements FileStorage {
  /**
   * @param uploadsDir Absolute or cwd-relative directory to write files into.
   * @param publicPath URL prefix the static route serves the directory under.
   */
  constructor(
    private readonly uploadsDir: string,
    private readonly publicPath = '/uploads',
  ) {}

  async save(file: FileToStore): Promise<StoredFile> {
    await mkdir(this.uploadsDir, { recursive: true });
    const extension = EXTENSION_BY_MIME[file.mimeType] ?? 'bin';
    const storageKey = `${randomUUID()}.${extension}`;
    await writeFile(path.join(this.uploadsDir, storageKey), file.buffer);
    return { storageKey, url: `${this.publicPath}/${storageKey}` };
  }

  async delete(storageKey: string): Promise<void> {
    // basename guards against any path traversal in a stored key.
    const target = path.join(this.uploadsDir, path.basename(storageKey));
    try {
      await unlink(target);
    } catch (error) {
      // Deletion is idempotent: a missing file is not an error.
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        throw error;
      }
    }
  }
}
