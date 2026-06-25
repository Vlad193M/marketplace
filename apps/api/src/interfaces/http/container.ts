import type { PrismaClient } from '../../generated/prisma/client.js';
import {
  PrismaUserRepository,
  PrismaProductRepository,
  PrismaProductImageRepository,
  PrismaCartRepository,
  PrismaOrderRepository,
  PrismaCategoryRepository,
} from '../../infrastructure/repositories/index.js';
import { BcryptPasswordHasher, JwtTokenService } from '../../infrastructure/auth/index.js';
import { LocalDiskStorage } from '../../infrastructure/storage/LocalDiskStorage.js';
import { PrismaCheckout } from '../../infrastructure/transaction/PrismaCheckout.js';
import {
  RegisterUserUseCase,
  LoginUserUseCase,
  ListProductsUseCase,
  ListCategoriesUseCase,
  CreateProductUseCase,
  UpdateProductUseCase,
  DeleteProductUseCase,
  AddProductImagesUseCase,
  DeleteProductImageUseCase,
  SetCoverImageUseCase,
  ReorderProductImagesUseCase,
  GetCartUseCase,
  AddToCartUseCase,
  UpdateCartItemUseCase,
  GetMyOrdersUseCase,
} from '../../application/use-cases/index.js';
import type {
  IUserRepository,
  IProductRepository,
  IProductImageRepository,
} from '../../application/ports/index.js';

/** Everything the HTTP controllers and middleware need, wired once. */
export interface AppContainer {
  users: IUserRepository;
  // Exposed for response shaping (reading a product + its images after a write);
  // controllers still go through use-cases for all business operations.
  products: IProductRepository;
  productImages: IProductImageRepository;
  tokenService: JwtTokenService;
  registerUser: RegisterUserUseCase;
  loginUser: LoginUserUseCase;
  listProducts: ListProductsUseCase;
  listCategories: ListCategoriesUseCase;
  createProduct: CreateProductUseCase;
  updateProduct: UpdateProductUseCase;
  deleteProduct: DeleteProductUseCase;
  addProductImages: AddProductImagesUseCase;
  deleteProductImage: DeleteProductImageUseCase;
  setCoverImage: SetCoverImageUseCase;
  reorderProductImages: ReorderProductImagesUseCase;
  getCart: GetCartUseCase;
  addToCart: AddToCartUseCase;
  updateCartItem: UpdateCartItemUseCase;
  getMyOrders: GetMyOrdersUseCase;
  checkout: PrismaCheckout;
}

/**
 * Composition root: instantiates the Prisma repositories and infrastructure
 * adapters and injects them into the use-cases. This is the only place that
 * knows both the concrete infrastructure and the application layer — the
 * use-cases themselves stay framework-agnostic.
 *
 * Note: non-checkout repositories are bound to the base `prisma` client.
 * Checkout instead opens its own transaction (see PrismaCheckout) and builds
 * tx-bound repositories there, so its writes are atomic.
 */
export function buildContainer(
  prisma: PrismaClient,
  jwtSecret: string,
  uploadsDir: string,
): AppContainer {
  const users = new PrismaUserRepository(prisma);
  const products = new PrismaProductRepository(prisma);
  const productImages = new PrismaProductImageRepository(prisma);
  const carts = new PrismaCartRepository(prisma);
  const orders = new PrismaOrderRepository(prisma);
  const categories = new PrismaCategoryRepository(prisma);

  const hasher = new BcryptPasswordHasher();
  const tokenService = new JwtTokenService(jwtSecret);
  const fileStorage = new LocalDiskStorage(uploadsDir);

  return {
    users,
    products,
    productImages,
    tokenService,
    registerUser: new RegisterUserUseCase(users, hasher),
    loginUser: new LoginUserUseCase(users, hasher),
    listProducts: new ListProductsUseCase(products),
    listCategories: new ListCategoriesUseCase(categories),
    createProduct: new CreateProductUseCase(products, categories),
    updateProduct: new UpdateProductUseCase(products, categories),
    deleteProduct: new DeleteProductUseCase(products),
    addProductImages: new AddProductImagesUseCase(products, productImages, fileStorage),
    deleteProductImage: new DeleteProductImageUseCase(products, productImages, fileStorage),
    setCoverImage: new SetCoverImageUseCase(products, productImages),
    reorderProductImages: new ReorderProductImagesUseCase(products, productImages),
    getCart: new GetCartUseCase(carts),
    addToCart: new AddToCartUseCase(products, carts),
    updateCartItem: new UpdateCartItemUseCase(products, carts),
    getMyOrders: new GetMyOrdersUseCase(orders),
    checkout: new PrismaCheckout(prisma),
  };
}
