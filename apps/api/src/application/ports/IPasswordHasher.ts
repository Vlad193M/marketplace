/**
 * Port for hashing passwords. The concrete bcrypt-backed adapter is wired in
 * Phase 3 (infrastructure); the application layer depends only on this seam, so
 * use-cases stay free of bcrypt and remain unit-testable with a fake.
 */
export interface IPasswordHasher {
  hash(plain: string): Promise<string>;
  /** Verifies a plaintext password against a previously produced hash. */
  compare(plain: string, hash: string): Promise<boolean>;
}
