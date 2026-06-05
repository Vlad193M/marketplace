import { ValidationError } from '../errors/ValidationError.js';

export interface CartItemProps {
  productId: string;
  quantity: number;
  /** Current unit price (in cents) of the referenced product, hydrated when the
   * cart is loaded. The cart is a live view — prices are only *snapshotted*
   * later, on the OrderItem, when the order is placed. */
  unitPriceCents: number;
}

export class CartItem {
  constructor(private readonly props: CartItemProps) {
    assertValidQuantity(props.quantity);
  }

  get productId(): string {
    return this.props.productId;
  }

  get quantity(): number {
    return this.props.quantity;
  }

  get unitPriceCents(): number {
    return this.props.unitPriceCents;
  }

  /** Line total for this item: quantity × unit price. */
  get lineTotalCents(): number {
    return this.props.quantity * this.props.unitPriceCents;
  }

  changeQuantity(quantity: number): void {
    assertValidQuantity(quantity);
    this.props.quantity = quantity;
  }

  increaseQuantity(by: number): void {
    assertValidQuantity(by);
    this.props.quantity += by;
  }
}

function assertValidQuantity(quantity: number): void {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new ValidationError('Quantity must be a positive integer');
  }
}
