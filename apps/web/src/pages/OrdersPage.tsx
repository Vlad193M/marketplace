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
        <EmptyState message="No orders yet — your receipts will show up here.">
          <Link to="/" className="btn btn--primary">
            Browse catalog
          </Link>
        </EmptyState>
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
              <span className="order__id">#{order.id}</span>
              <span className="badge badge--brand">{order.status}</span>
              <span className="order__date">{formatDate(order.createdAt)}</span>
            </header>
            <ul className="order__items">
              {order.items.map((item) => (
                <li key={item.productId}>
                  <span>
                    {item.quantity} × {productsById.get(item.productId)?.title ?? item.productId}
                  </span>
                  <span className="num">{formatPrice(item.lineTotalCents)}</span>
                </li>
              ))}
            </ul>
            <footer className="order__total">
              Total <span className="num">{formatPrice(order.totalCents)}</span>
            </footer>
          </li>
        ))}
      </ul>
    </section>
  );
}
