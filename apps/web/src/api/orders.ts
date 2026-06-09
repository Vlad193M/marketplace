import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { OrderDto } from '@marketplace/shared';
import { apiClient } from './client';
import { queryKeys } from './queryClient';

export function useMyOrders() {
  return useQuery({
    queryKey: queryKeys.orders,
    queryFn: async () => {
      const { data } = await apiClient.get<OrderDto[]>('/orders');
      return data;
    },
  });
}

export function useCreateOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { data } = await apiClient.post<OrderDto>('/orders');
      return data;
    },
    onSuccess: () => {
      // Checkout empties the cart, records an order, and decrements stock.
      void qc.invalidateQueries({ queryKey: queryKeys.cart });
      void qc.invalidateQueries({ queryKey: queryKeys.orders });
      void qc.invalidateQueries({ queryKey: ['products'] });
      void qc.invalidateQueries({ queryKey: ['product'] });
    },
  });
}
