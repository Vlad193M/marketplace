import type { IPasswordHasher } from '../../../src/application/ports/IPasswordHasher.js';

/** Deterministic fake hasher for unit tests — prefixes the plaintext so tests
 * can assert "the password was hashed" without bcrypt. */
export class FakePasswordHasher implements IPasswordHasher {
  async hash(plain: string): Promise<string> {
    return `hashed:${plain}`;
  }

  /** Mirrors `hash`: the plaintext matches when its deterministic hash equals
   * the stored value. */
  async compare(plain: string, hash: string): Promise<boolean> {
    return hash === `hashed:${plain}`;
  }
}
