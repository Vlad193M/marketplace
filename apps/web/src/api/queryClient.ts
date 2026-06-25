import { QueryClient } from '@tanstack/react-query';

/** Shared TanStack Query client. Retries are kept low so failures surface
 * quickly in the UI instead of hanging on loading states. */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 30_000,
    },
  },
});

/** Centralized query keys so hooks and invalidations stay in sync. The catalog
 * key carries the full filter set, so every distinct search/filter/sort/page
 * combination is cached independently. */
export const queryKeys = {
  products: (filters?: Record<string, unknown>) => ['products', filters ?? {}] as const,
  product: (id: string) => ['product', id] as const,
  categories: ['categories'] as const,
  cart: ['cart'] as const,
  orders: ['orders'] as const,
};
