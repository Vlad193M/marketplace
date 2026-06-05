/**
 * Generates a unique identifier for newly created entities.
 *
 * Uses the Web Crypto API (`crypto.randomUUID`), a global available in Node 20+
 * and browsers — no framework or Node-module import, keeping the domain pure.
 * In Phase 3 the database (`@default(cuid())`) is the source of truth for ids;
 * this just lets the domain construct fully-formed entities in isolation/tests.
 */
export function generateId(): string {
  return globalThis.crypto.randomUUID();
}
