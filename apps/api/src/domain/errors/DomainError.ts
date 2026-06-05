/**
 * Base class for all domain/business-rule errors. The HTTP layer (Phase 3)
 * maps concrete subclasses to status codes in a central error handler, so the
 * domain itself never knows about HTTP.
 */
export abstract class DomainError extends Error {
  constructor(message: string) {
    super(message);
    // `new.target.name` gives the concrete subclass name (e.g. "OutOfStockError").
    this.name = new.target.name;
    // Restore the prototype chain so `instanceof` works after transpilation.
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
