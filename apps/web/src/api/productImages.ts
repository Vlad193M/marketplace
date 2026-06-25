import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ProductDto } from '@marketplace/shared';
import { apiClient } from './client';
import { queryKeys } from './queryClient';

/** Invalidates every cached view that embeds product images. */
function useImageInvalidation() {
  const qc = useQueryClient();
  return (product: ProductDto) => {
    void qc.invalidateQueries({ queryKey: ['products'] });
    void qc.invalidateQueries({ queryKey: queryKeys.product(product.id) });
  };
}

/** Uploads a single image to a product, reporting upload progress (0–100). The
 * server returns the updated product (with all images), so the cache stays in
 * sync. Uploading one file per request gives true per-file progress. */
export function useAddProductImage() {
  const invalidate = useImageInvalidation();
  return useMutation({
    mutationFn: async ({
      productId,
      file,
      onProgress,
    }: {
      productId: string;
      file: File;
      onProgress?: (percent: number) => void;
    }) => {
      const form = new FormData();
      form.append('images', file);
      const { data } = await apiClient.post<ProductDto>(`/products/${productId}/images`, form, {
        onUploadProgress: (event) => {
          if (onProgress && event.total) {
            onProgress(Math.round((event.loaded / event.total) * 100));
          }
        },
      });
      return data;
    },
    onSuccess: invalidate,
  });
}

export function useDeleteProductImage() {
  const invalidate = useImageInvalidation();
  return useMutation({
    mutationFn: async ({ productId, imageId }: { productId: string; imageId: string }) => {
      const { data } = await apiClient.delete<ProductDto>(
        `/products/${productId}/images/${imageId}`,
      );
      return data;
    },
    onSuccess: invalidate,
  });
}

export function useSetCoverImage() {
  const invalidate = useImageInvalidation();
  return useMutation({
    mutationFn: async ({ productId, imageId }: { productId: string; imageId: string }) => {
      const { data } = await apiClient.patch<ProductDto>(
        `/products/${productId}/images/${imageId}/cover`,
      );
      return data;
    },
    onSuccess: invalidate,
  });
}

export function useReorderProductImages() {
  const invalidate = useImageInvalidation();
  return useMutation({
    mutationFn: async ({ productId, imageIds }: { productId: string; imageIds: string[] }) => {
      const { data } = await apiClient.patch<ProductDto>(`/products/${productId}/images/reorder`, {
        imageIds,
      });
      return data;
    },
    onSuccess: invalidate,
  });
}
