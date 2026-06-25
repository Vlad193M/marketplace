import type { Request, Response } from 'express';
import type { ProductQuery, ProductListResponse, ReorderImagesInput } from '@marketplace/shared';
import type { AppContainer } from '../container.js';
import type { Category } from '../../../domain/entities/Category.js';
import type { UploadedImage } from '../../../application/use-cases/AddProductImages.js';
import { ProductNotFoundError } from '../../../domain/errors/index.js';
import { requireUser } from '../request.js';
import { toProductDto } from '../presenters.js';

/** Product endpoints. Catalog reads are public; writes require a seller and,
 * for update/delete and all image operations, ownership (enforced in the
 * use-cases). Responses embed the product's category and its images (sorted by
 * position) plus a `coverImageUrl` — purely response shaping, no business logic. */
export function createProductController(c: AppContainer) {
  /** Builds a categoryId -> Category lookup for enriching product responses. */
  const categoriesById = async (): Promise<Map<string, Category>> => {
    const categories = await c.listCategories.execute();
    return new Map(categories.map((category) => [category.id, category]));
  };

  /** Re-reads a product with its category and images and shapes the response.
   * Used by the write endpoints so the client gets the updated product back. */
  const presentProduct = async (productId: string) => {
    const [product, byId, images] = await Promise.all([
      c.products.findById(productId),
      categoriesById(),
      c.productImages.listByProduct(productId),
    ]);
    if (!product) {
      throw new ProductNotFoundError(productId);
    }
    return toProductDto(product, byId.get(product.categoryId), images);
  };

  /** Maps multer's parsed files onto the use-case's input shape. */
  const parseFiles = (req: Request): UploadedImage[] => {
    const files = (req.files as Express.Multer.File[] | undefined) ?? [];
    return files.map((file) => ({
      buffer: file.buffer,
      mimeType: file.mimetype,
      originalName: file.originalname,
      size: file.size,
    }));
  };

  return {
    list: async (req: Request, res: Response) => {
      // Defaults (page, pageSize, sortBy) are applied by validateQuery upstream.
      const query = req.validatedQuery as ProductQuery;
      const [page, byId] = await Promise.all([c.listProducts.execute(query), categoriesById()]);
      const imagesByProduct = await c.productImages.listByProductIds(
        page.items.map((product) => product.id),
      );
      const response: ProductListResponse = {
        items: page.items.map((product) =>
          toProductDto(
            product,
            byId.get(product.categoryId),
            imagesByProduct.get(product.id) ?? [],
          ),
        ),
        total: page.total,
        page: page.page,
        pageSize: page.pageSize,
      };
      res.json(response);
    },

    create: async (req: Request, res: Response) => {
      const product = await c.createProduct.execute(requireUser(req), req.body);
      const byId = await categoriesById();
      // A freshly created product has no images yet.
      res.status(201).json(toProductDto(product, byId.get(product.categoryId), []));
    },

    update: async (req: Request, res: Response) => {
      const id = req.params.id as string;
      await c.updateProduct.execute(requireUser(req), id, req.body);
      res.json(await presentProduct(id));
    },

    remove: async (req: Request, res: Response) => {
      const id = req.params.id as string;
      await c.deleteProduct.execute(requireUser(req), id);
      res.status(204).send();
    },

    addImages: async (req: Request, res: Response) => {
      const id = req.params.id as string;
      await c.addProductImages.execute(requireUser(req), id, parseFiles(req));
      res.status(201).json(await presentProduct(id));
    },

    removeImage: async (req: Request, res: Response) => {
      const id = req.params.id as string;
      const imageId = req.params.imageId as string;
      await c.deleteProductImage.execute(requireUser(req), id, imageId);
      res.json(await presentProduct(id));
    },

    setCover: async (req: Request, res: Response) => {
      const id = req.params.id as string;
      const imageId = req.params.imageId as string;
      await c.setCoverImage.execute(requireUser(req), id, imageId);
      res.json(await presentProduct(id));
    },

    reorder: async (req: Request, res: Response) => {
      const id = req.params.id as string;
      const { imageIds } = req.body as ReorderImagesInput;
      await c.reorderProductImages.execute(requireUser(req), id, imageIds);
      res.json(await presentProduct(id));
    },
  };
}
