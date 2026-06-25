import type {
  FileStorage,
  FileToStore,
  StoredFile,
} from '../../../src/application/ports/IFileStorage.js';

/** In-memory FileStorage for unit tests. Records every save/delete so tests can
 * assert that the use-cases persist and clean up files via the port — without
 * touching the real filesystem. */
export class FakeFileStorage implements FileStorage {
  readonly saved: { storageKey: string; mimeType: string; originalName: string }[] = [];
  readonly deleted: string[] = [];
  private counter = 0;

  async save(file: FileToStore): Promise<StoredFile> {
    const storageKey = `fake-key-${++this.counter}`;
    this.saved.push({ storageKey, mimeType: file.mimeType, originalName: file.originalName });
    return { storageKey, url: `/uploads/${storageKey}` };
  }

  async delete(storageKey: string): Promise<void> {
    this.deleted.push(storageKey);
  }
}
