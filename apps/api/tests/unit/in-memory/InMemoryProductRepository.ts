import { DEFAULT_PAGE_SIZE } from '@marketplace/shared';
import type {
  IProductRepository,
  ProductListFilter,
  PaginatedProducts,
} from '../../../src/application/ports/IProductRepository.js';
import { Product } from '../../../src/domain/entities/Product.js';

/** In-memory IProductRepository for unit tests. Mirrors the filtering, sorting,
 * and pagination semantics of the Prisma implementation. Insertion order stands
 * in for `createdAt`, so the last-seeded product is the "newest". */
export class InMemoryProductRepository implements IProductRepository {
  private readonly products = new Map<string, Product>();

  async findById(id: string): Promise<Product | null> {
    return this.products.get(id) ?? null;
  }

  async list(filter: ProductListFilter = {}): Promise<PaginatedProducts> {
    const page = filter.page ?? 1;
    const pageSize = filter.pageSize ?? DEFAULT_PAGE_SIZE;
    const sortBy = filter.sortBy ?? 'newest';

    const matched = [...this.products.values()].filter((product) => matches(product, filter));
    const sorted = sortProducts(matched, sortBy);

    const start = (page - 1) * pageSize;
    const items = sorted.slice(start, start + pageSize);

    return { items, total: matched.length, page, pageSize };
  }

  async save(product: Product): Promise<void> {
    this.products.set(product.id, product);
  }

  async delete(id: string): Promise<void> {
    this.products.delete(id);
  }

  /** Test helper: preloads an already-built product. */
  seed(product: Product): Product {
    this.products.set(product.id, product);
    return product;
  }
}

function matches(product: Product, filter: ProductListFilter): boolean {
  if (filter.categoryId && product.categoryId !== filter.categoryId) return false;
  if (filter.minPriceCents !== undefined && product.priceCents < filter.minPriceCents) return false;
  if (filter.maxPriceCents !== undefined && product.priceCents > filter.maxPriceCents) return false;
  if (filter.inStock && product.stock <= 0) return false;
  if (filter.q) {
    const needle = filter.q.toLowerCase();
    const haystack = `${product.title} ${product.description}`.toLowerCase();
    if (!haystack.includes(needle)) return false;
  }
  return true;
}

function sortProducts(
  products: Product[],
  sortBy: NonNullable<ProductListFilter['sortBy']>,
): Product[] {
  switch (sortBy) {
    case 'priceAsc':
      return [...products].sort((a, b) => a.priceCents - b.priceCents);
    case 'priceDesc':
      return [...products].sort((a, b) => b.priceCents - a.priceCents);
    case 'newest':
    default:
      // Insertion order ascending; newest (last seeded) first.
      return [...products].reverse();
  }
}
