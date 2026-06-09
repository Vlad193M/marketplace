import { useProducts } from './products';
import { useAuth } from '../auth/AuthContext';

/** The current seller's own products, derived from the catalog query (the API
 * has no dedicated "my products" endpoint). Reuses the products cache so seller
 * writes and catalog views invalidate together. */
export function useMyProducts() {
  const { user } = useAuth();
  const query = useProducts();
  return {
    ...query,
    data: user ? query.data?.filter((product) => product.sellerId === user.id) : [],
  };
}
