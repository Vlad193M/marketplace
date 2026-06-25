import type {
  IProductRepository,
  ProductListFilter,
  PaginatedProducts,
} from '../ports/IProductRepository.js';

/** Lists the product catalog with search, filters, sort, and pagination. The
 * actual querying is delegated to the repository; this use-case is the stable
 * entry point the interfaces layer calls. */
export class ListProductsUseCase {
  constructor(private readonly products: IProductRepository) {}

  async execute(filter?: ProductListFilter): Promise<PaginatedProducts> {
    return this.products.list(filter);
  }
}
