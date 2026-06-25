import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  ProductDto,
  ProductListResponse,
  CategoryDto,
  CreateProductInput,
  UpdateProductInput,
  ProductQuery,
} from '@marketplace/shared';
import { MAX_PAGE_SIZE } from '@marketplace/shared';
import { apiClient } from './client';
import { queryKeys } from './queryClient';

// --- Reads ------------------------------------------------------------------

/** The browse catalog: search, filters, sort, and pagination. The filter set is
 * the query key, so each combination is cached separately; previous data is kept
 * while the next page loads to avoid a flash of empty state. */
export function useCatalog(filters: Partial<ProductQuery>) {
  return useQuery({
    queryKey: queryKeys.products(filters),
    queryFn: async () => {
      const { data } = await apiClient.get<ProductListResponse>('/products', { params: filters });
      return data;
    },
    placeholderData: keepPreviousData,
  });
}

/** The full catalog as a flat list, used by views that resolve product details
 * by id (cart, orders, checkout, seller dashboard) rather than browse. Fetches a
 * single large page since these lookups need every product, not a filtered
 * slice. Unchanged contract (a `ProductDto[]`) so those callers stay untouched. */
export function useProducts() {
  return useQuery({
    queryKey: queryKeys.products({ all: true }),
    queryFn: async () => {
      const { data } = await apiClient.get<ProductListResponse>('/products', {
        params: { pageSize: MAX_PAGE_SIZE },
      });
      return data.items;
    },
  });
}

/** A single product. The API has no GET /products/:id, so we resolve it from the
 * catalog list and surface "not found" as a null result the page can render. A
 * large page size keeps the lookup working now that the catalog is paginated. */
export function useProduct(id: string) {
  return useQuery({
    queryKey: queryKeys.product(id),
    queryFn: async () => {
      const { data } = await apiClient.get<ProductListResponse>('/products', {
        params: { pageSize: MAX_PAGE_SIZE },
      });
      return data.items.find((product) => product.id === id) ?? null;
    },
  });
}

export function useCategories() {
  return useQuery({
    queryKey: queryKeys.categories,
    queryFn: async () => {
      const { data } = await apiClient.get<CategoryDto[]>('/categories');
      return data;
    },
    staleTime: 5 * 60_000, // reference data — rarely changes
  });
}

// --- Seller writes ----------------------------------------------------------

export function useCreateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateProductInput) => {
      const { data } = await apiClient.post<ProductDto>('/products', input);
      return data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['products'] });
    },
  });
}

export function useUpdateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, input }: { id: string; input: UpdateProductInput }) => {
      const { data } = await apiClient.put<ProductDto>(`/products/${id}`, input);
      return data;
    },
    onSuccess: (product) => {
      void qc.invalidateQueries({ queryKey: ['products'] });
      void qc.invalidateQueries({ queryKey: queryKeys.product(product.id) });
    },
  });
}

export function useDeleteProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/products/${id}`);
      return id;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['products'] });
    },
  });
}
