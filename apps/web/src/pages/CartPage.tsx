import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart, useUpdateCartItem } from '../api/cart';
import { useProducts } from '../api/products';
import { getErrorMessage } from '../api/client';
import { formatPrice } from '../lib/format';
import { Loading, ErrorState, EmptyState } from '../components/states';

export function CartPage() {
  const navigate = useNavigate();
  const cart = useCart();
  const products = useProducts();
  const updateItem = useUpdateCartItem();
  const [error, setError] = useState<string | null>(null);

  // Cart items carry only productId; resolve titles/stock from the catalog.
  const productsById = new Map((products.data ?? []).map((p) => [p.id, p]));

  const changeQuantity = async (productId: string, quantity: number) => {
    setError(null);
    try {
      await updateItem.mutateAsync({ productId, quantity });
    } catch (err) {
      setError(getErrorMessage(err, 'Could not update the cart'));
    }
  };

  if (cart.isLoading) return <Loading label="Loading cart…" />;
  if (cart.isError) {
    return <ErrorState message={getErrorMessage(cart.error, 'Could not load your cart')} />;
  }

  const items = cart.data?.items ?? [];

  return (
    <section>
      <h1>Your cart</h1>
      {error && (
        <p className="state state--error" role="alert">
          {error}
        </p>
      )}

      {items.length === 0 ? (
        <EmptyState message="Your cart is empty — find something worth tagging.">
          <Link to="/" className="btn btn--primary">
            Browse catalog
          </Link>
        </EmptyState>
      ) : (
        <>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th className="num">Unit price</th>
                  <th>Quantity</th>
                  <th className="num">Line total</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const product = productsById.get(item.productId);
                  const maxStock = product?.stock ?? item.quantity;
                  return (
                    <tr key={item.productId}>
                      <td>{product?.title ?? item.productId}</td>
                      <td className="num">{formatPrice(item.unitPriceCents)}</td>
                      <td>
                        <input
                          type="number"
                          min={1}
                          max={maxStock}
                          value={item.quantity}
                          disabled={updateItem.isPending}
                          onChange={(e) =>
                            changeQuantity(item.productId, Math.max(1, Number(e.target.value) || 1))
                          }
                          className="qty-input"
                        />
                      </td>
                      <td className="num">{formatPrice(item.lineTotalCents)}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn--ghost"
                          disabled={updateItem.isPending}
                          onClick={() => changeQuantity(item.productId, 0)}
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="cart__footer">
            <strong className="cart__total">
              Total <span className="num">{formatPrice(cart.data?.totalCents ?? 0)}</span>
            </strong>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => navigate('/checkout')}
            >
              Checkout
            </button>
          </div>
        </>
      )}
    </section>
  );
}
