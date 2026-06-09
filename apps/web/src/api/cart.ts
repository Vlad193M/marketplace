import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CartDto, AddToCartInput, UpdateCartItemInput } from '@marketplace/shared';
import { apiClient } from './client';
import { queryKeys } from './queryClient';

export function useCart() {
  return useQuery({
    queryKey: queryKeys.cart,
    queryFn: async () => {
      const { data } = await apiClient.get<CartDto>('/cart');
      return data;
    },
  });
}

export function useAddToCart() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: AddToCartInput) => {
      const { data } = await apiClient.post<CartDto>('/cart/items', input);
      return data;
    },
    onSuccess: (cart) => {
      // Write the fresh cart straight into the cache, then revalidate.
      qc.setQueryData(queryKeys.cart, cart);
      void qc.invalidateQueries({ queryKey: queryKeys.cart });
    },
  });
}

export function useUpdateCartItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: UpdateCartItemInput) => {
      const { data } = await apiClient.patch<CartDto>(`/cart/items/${input.productId}`, input);
      return data;
    },
    onSuccess: (cart) => {
      qc.setQueryData(queryKeys.cart, cart);
      void qc.invalidateQueries({ queryKey: queryKeys.cart });
    },
  });
}
