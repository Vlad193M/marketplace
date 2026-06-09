import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useProduct } from '../api/products';
import { useAddToCart } from '../api/cart';
import { useAuth } from '../auth/AuthContext';
import { getErrorMessage } from '../api/client';
import { formatPrice } from '../lib/format';
import { Loading, ErrorState, EmptyState } from '../components/states';

export function ProductPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const product = useProduct(id);
  const addToCart = useAddToCart();

  const [quantity, setQuantity] = useState(1);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (product.isLoading) return <Loading label="Loading product…" />;
  if (product.isError) {
    return <ErrorState message={getErrorMessage(product.error, 'Could not load product')} />;
  }
  if (!product.data) {
    return (
      <div>
        <EmptyState message="This product does not exist." />
        <Link to="/">Back to catalog</Link>
      </div>
    );
  }

  const item = product.data;
  const outOfStock = item.stock === 0;

  const handleAdd = async () => {
    setError(null);
    setFeedback(null);
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: `/products/${id}` } } });
      return;
    }
    try {
      await addToCart.mutateAsync({ productId: item.id, quantity });
      setFeedback(`Added ${quantity} × ${item.title} to your cart.`);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not add to cart'));
    }
  };

  return (
    <article className="product">
      <Link to="/" className="back-link">
        ← Back to catalog
      </Link>
      <h1>{item.title}</h1>
      <p className="product__category">{item.category?.name ?? 'Uncategorized'}</p>
      <p className="product__price">{formatPrice(item.priceCents)}</p>
      <p className={`product__stock ${outOfStock ? 'product__stock--out' : ''}`}>
        {outOfStock ? 'Out of stock' : `${item.stock} in stock`}
      </p>
      <p className="product__description">{item.description}</p>

      <div className="product__buy">
        <label className="field field--inline">
          <span>Quantity</span>
          <input
            type="number"
            min={1}
            max={item.stock}
            value={quantity}
            disabled={outOfStock}
            onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
          />
        </label>
        <button
          type="button"
          className="btn btn--primary"
          onClick={handleAdd}
          disabled={outOfStock || addToCart.isPending}
        >
          {addToCart.isPending ? 'Adding…' : 'Add to cart'}
        </button>
      </div>

      {feedback && <p className="state state--success">{feedback}</p>}
      {error && (
        <p className="state state--error" role="alert">
          {error}
        </p>
      )}
    </article>
  );
}
