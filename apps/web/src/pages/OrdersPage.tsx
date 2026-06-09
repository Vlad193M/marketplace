import { Link } from 'react-router-dom';
import { useMyOrders } from '../api/orders';
import { useProducts } from '../api/products';
import { getErrorMessage } from '../api/client';
import { formatPrice, formatDate } from '../lib/format';
import { Loading, ErrorState, EmptyState } from '../components/states';

export function OrdersPage() {
  const orders = useMyOrders();
  const products = useProducts();
  const productsById = new Map((products.data ?? []).map((p) => [p.id, p]));

  if (orders.isLoading) return <Loading label="Loading orders…" />;
  if (orders.isError) {
    return <ErrorState message={getErrorMessage(orders.error, 'Could not load your orders')} />;
  }

  if (!orders.data || orders.data.length === 0) {
    return (
      <section>
        <h1>My orders</h1>
        <EmptyState message="You have not placed any orders yet." />
        <Link to="/" className="btn btn--primary">
          Browse catalog
        </Link>
      </section>
    );
  }

  return (
    <section>
      <h1>My orders</h1>
      <ul className="orders">
        {orders.data.map((order) => (
          <li key={order.id} className="order">
            <header className="order__head">
              <span className="order__id">Order {order.id}</span>
              <span className="badge">{order.status}</span>
              <span className="order__date">{formatDate(order.createdAt)}</span>
            </header>
            <ul className="order__items">
              {order.items.map((item) => (
                <li key={item.productId}>
                  {item.quantity} × {productsById.get(item.productId)?.title ?? item.productId} —{' '}
                  {formatPrice(item.lineTotalCents)}
                </li>
              ))}
            </ul>
            <footer className="order__total">Total: {formatPrice(order.totalCents)}</footer>
          </li>
        ))}
      </ul>
    </section>
  );
}
