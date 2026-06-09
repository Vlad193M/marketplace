import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../api/cart';
import { useProducts } from '../api/products';
import { useCreateOrder } from '../api/orders';
import { getErrorMessage } from '../api/client';
import { formatPrice } from '../lib/format';
import { Loading, ErrorState, EmptyState } from '../components/states';
import type { OrderDto } from '@marketplace/shared';

export function CheckoutPage() {
  const cart = useCart();
  const products = useProducts();
  const createOrder = useCreateOrder();
  const [confirmed, setConfirmed] = useState<OrderDto | null>(null);
  const [error, setError] = useState<string | null>(null);

  const productsById = new Map((products.data ?? []).map((p) => [p.id, p]));

  const placeOrder = async () => {
    setError(null);
    try {
      const order = await createOrder.mutateAsync();
      setConfirmed(order);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not place the order'));
    }
  };

  // Order confirmation.
  if (confirmed) {
    return (
      <section className="confirmation">
        <h1>Thank you!</h1>
        <p className="state state--success">
          Order <code>{confirmed.id}</code> placed for {formatPrice(confirmed.totalCents)}.
        </p>
        <div className="confirmation__actions">
          <Link to="/orders" className="btn btn--primary">
            View my orders
          </Link>
          <Link to="/" className="btn btn--ghost">
            Continue shopping
          </Link>
        </div>
      </section>
    );
  }

  if (cart.isLoading) return <Loading label="Loading checkout…" />;
  if (cart.isError) {
    return <ErrorState message={getErrorMessage(cart.error, 'Could not load your cart')} />;
  }

  const items = cart.data?.items ?? [];
  if (items.length === 0) {
    return (
      <section>
        <h1>Checkout</h1>
        <EmptyState message="Your cart is empty — nothing to check out." />
        <Link to="/" className="btn btn--primary">
          Browse catalog
        </Link>
      </section>
    );
  }

  return (
    <section>
      <h1>Checkout</h1>
      {error && (
        <p className="state state--error" role="alert">
          {error}
        </p>
      )}
      <table className="table">
        <thead>
          <tr>
            <th>Product</th>
            <th>Quantity</th>
            <th>Line total</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.productId}>
              <td>{productsById.get(item.productId)?.title ?? item.productId}</td>
              <td>{item.quantity}</td>
              <td>{formatPrice(item.lineTotalCents)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="cart__footer">
        <strong className="cart__total">Total: {formatPrice(cart.data?.totalCents ?? 0)}</strong>
        <button
          type="button"
          className="btn btn--primary"
          onClick={placeOrder}
          disabled={createOrder.isPending}
        >
          {createOrder.isPending ? 'Placing order…' : 'Place order'}
        </button>
      </div>
    </section>
  );
}
