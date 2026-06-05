import { CartItem } from './CartItem.js';
import { generateId } from '../support/id.js';

export interface CartProps {
  id: string;
  userId: string;
  items: CartItem[];
}

export class Cart {
  private constructor(private readonly props: CartProps) {}

  static create(input: { userId: string; items?: CartItem[]; id?: string }): Cart {
    return new Cart({
      id: input.id ?? generateId(),
      userId: input.userId,
      items: input.items ?? [],
    });
  }

  /** Convenience constructor for a fresh, empty cart. */
  static createEmpty(userId: string): Cart {
    return Cart.create({ userId, items: [] });
  }

  static fromPersistence(props: CartProps): Cart {
    return new Cart({ ...props, items: [...props.items] });
  }

  get id(): string {
    return this.props.id;
  }

  get userId(): string {
    return this.props.userId;
  }

  /** Read-only snapshot of the cart's items. */
  get items(): readonly CartItem[] {
    return this.props.items;
  }

  /** Sum of every line total, in cents. Empty cart → 0. */
  get totalCents(): number {
    return this.props.items.reduce((sum, item) => sum + item.lineTotalCents, 0);
  }

  isEmpty(): boolean {
    return this.props.items.length === 0;
  }

  findItem(productId: string): CartItem | undefined {
    return this.props.items.find((item) => item.productId === productId);
  }

  /**
   * Adds `quantity` of a product to the cart. If the product is already in the
   * cart its quantity is increased; otherwise a new line is appended.
   */
  addItem(productId: string, quantity: number, unitPriceCents: number): void {
    const existing = this.findItem(productId);
    if (existing) {
      existing.increaseQuantity(quantity);
      return;
    }
    this.props.items.push(new CartItem({ productId, quantity, unitPriceCents }));
  }

  /** Sets an item's quantity. A quantity of 0 removes the item. */
  setItemQuantity(productId: string, quantity: number): void {
    if (quantity === 0) {
      this.removeItem(productId);
      return;
    }
    const item = this.findItem(productId);
    if (!item) {
      return;
    }
    item.changeQuantity(quantity);
  }

  removeItem(productId: string): void {
    this.props.items = this.props.items.filter((item) => item.productId !== productId);
  }

  clear(): void {
    this.props.items = [];
  }
}
