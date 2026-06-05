import { OutOfStockError } from '../errors/OutOfStockError.js';
import { ValidationError } from '../errors/ValidationError.js';
import { generateId } from '../support/id.js';

export interface ProductProps {
  id: string;
  title: string;
  description: string;
  /** Price in integer cents; must be > 0. */
  priceCents: number;
  /** Available stock; must be a non-negative integer. */
  stock: number;
  sellerId: string;
  categoryId: string;
}

export class Product {
  private constructor(private readonly props: ProductProps) {}

  /** Creates a new product, enforcing the price/stock invariants. */
  static create(input: {
    title: string;
    description: string;
    priceCents: number;
    stock: number;
    sellerId: string;
    categoryId: string;
    id?: string;
  }): Product {
    assertValidPrice(input.priceCents);
    assertValidStock(input.stock);
    return new Product({
      id: input.id ?? generateId(),
      title: input.title,
      description: input.description,
      priceCents: input.priceCents,
      stock: input.stock,
      sellerId: input.sellerId,
      categoryId: input.categoryId,
    });
  }

  /** Rehydrates a product from persisted data (invariants assumed already met). */
  static fromPersistence(props: ProductProps): Product {
    return new Product({ ...props });
  }

  get id(): string {
    return this.props.id;
  }

  get title(): string {
    return this.props.title;
  }

  get description(): string {
    return this.props.description;
  }

  get priceCents(): number {
    return this.props.priceCents;
  }

  get stock(): number {
    return this.props.stock;
  }

  get sellerId(): string {
    return this.props.sellerId;
  }

  get categoryId(): string {
    return this.props.categoryId;
  }

  /** True when the given user owns (is the seller of) this product. */
  ownedBy(userId: string): boolean {
    return this.props.sellerId === userId;
  }

  /** True when there is enough stock to satisfy `quantity`. */
  hasStockFor(quantity: number): boolean {
    return this.props.stock >= quantity;
  }

  /**
   * Decreases stock by `quantity` (used when an order is placed).
   * @throws ValidationError if quantity is not a positive integer.
   * @throws OutOfStockError if there is not enough stock.
   */
  decreaseStock(quantity: number): void {
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new ValidationError('Quantity must be a positive integer');
    }
    if (this.props.stock < quantity) {
      throw new OutOfStockError(this.props.id, this.props.stock, quantity);
    }
    this.props.stock -= quantity;
  }

  rename(title: string): void {
    if (title.length === 0) {
      throw new ValidationError('Title is required');
    }
    this.props.title = title;
  }

  changeDescription(description: string): void {
    if (description.length === 0) {
      throw new ValidationError('Description is required');
    }
    this.props.description = description;
  }

  changePrice(priceCents: number): void {
    assertValidPrice(priceCents);
    this.props.priceCents = priceCents;
  }

  changeStock(stock: number): void {
    assertValidStock(stock);
    this.props.stock = stock;
  }

  changeCategory(categoryId: string): void {
    if (categoryId.length === 0) {
      throw new ValidationError('Category is required');
    }
    this.props.categoryId = categoryId;
  }
}

function assertValidPrice(priceCents: number): void {
  if (!Number.isInteger(priceCents) || priceCents <= 0) {
    throw new ValidationError('Price must be a positive integer number of cents');
  }
}

function assertValidStock(stock: number): void {
  if (!Number.isInteger(stock) || stock < 0) {
    throw new ValidationError('Stock must be a non-negative integer');
  }
}
