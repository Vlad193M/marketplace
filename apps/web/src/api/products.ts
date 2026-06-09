import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  ProductDto,
  CategoryDto,
  CreateProductInput,
  UpdateProductInput,
} from '@marketplace/shared';
import { apiClient } from './client';
import { queryKeys } from './queryClient';

// --- Reads ------------------------------------------------------------------

/** Catalog listing, optionally filtered by category. */
export function useProducts(categoryId?: string) {
  return useQuery({
    queryKey: queryKeys.products(categoryId),
    queryFn: async () => {
      const { data } = await apiClient.get<ProductDto[]>('/products', {
        params: categoryId ? { categoryId } : undefined,
      });
      return data;
    },
  });
}

/** A single product. The API has no GET /products/:id, so we resolve it from the
 * catalog list and surface "not found" as a null result the page can render. */
export function useProduct(id: string) {
  return useQuery({
    queryKey: queryKeys.product(id),
    queryFn: async () => {
      const { data } = await apiClient.get<ProductDto[]>('/products');
      return data.find((product) => product.id === id) ?? null;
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
