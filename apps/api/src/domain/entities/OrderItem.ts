import { Product } from './Product.js';
import { ValidationError } from '../errors/ValidationError.js';

export interface OrderItemProps {
  productId: string;
  quantity: number;
  /** Snapshot of the product's unit price at purchase time. */
  unitPriceCents: number;
}

export class OrderItem {
  private constructor(private readonly props: OrderItemProps) {}

  /**
   * Creates an order line from a product, snapshotting its current price so the
   * order does not "follow" later price changes.
   * @throws ValidationError if quantity is not a positive integer.
   */
  static create(product: Product, quantity: number): OrderItem {
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new ValidationError('Quantity must be a positive integer');
    }
    return new OrderItem({
      productId: product.id,
      quantity,
      unitPriceCents: product.priceCents,
    });
  }

  static fromPersistence(props: OrderItemProps): OrderItem {
    return new OrderItem({ ...props });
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

  /** Line total: quantity × snapshotted unit price. */
  get lineTotalCents(): number {
    return this.props.quantity * this.props.unitPriceCents;
  }
}
