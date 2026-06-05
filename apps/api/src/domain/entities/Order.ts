import { OrderItem } from './OrderItem.js';
import { EmptyCartError } from '../errors/EmptyCartError.js';
import { generateId } from '../support/id.js';

export type OrderStatus = 'PENDING' | 'PAID' | 'SHIPPED' | 'CANCELLED';

export interface OrderProps {
  id: string;
  buyerId: string;
  items: OrderItem[];
  totalCents: number;
  status: OrderStatus;
  createdAt: Date;
}

export class Order {
  private constructor(private readonly props: OrderProps) {}

  /**
   * Creates a new PENDING order from already-prepared (price-snapshotted) items
   * and computes the total.
   * @throws EmptyCartError if there are no items.
   */
  static create(buyerId: string, items: OrderItem[]): Order {
    if (items.length === 0) {
      throw new EmptyCartError();
    }
    const totalCents = items.reduce((sum, item) => sum + item.lineTotalCents, 0);
    return new Order({
      id: generateId(),
      buyerId,
      items,
      totalCents,
      status: 'PENDING',
      createdAt: new Date(),
    });
  }

  static fromPersistence(props: OrderProps): Order {
    return new Order({ ...props, items: [...props.items] });
  }

  get id(): string {
    return this.props.id;
  }

  get buyerId(): string {
    return this.props.buyerId;
  }

  get items(): readonly OrderItem[] {
    return this.props.items;
  }

  get totalCents(): number {
    return this.props.totalCents;
  }

  get status(): OrderStatus {
    return this.props.status;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }
}
