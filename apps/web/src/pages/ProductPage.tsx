import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useProduct } from '../api/products';
import { useAddToCart } from '../api/cart';
import { useAuth } from '../auth/AuthContext';
import { getErrorMessage } from '../api/client';
import { Loading, ErrorState, EmptyState } from '../components/states';
import { PriceTag } from '../components/PriceTag';
import { ProductGallery } from '../components/ProductGallery';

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
    <article>
      <Link to="/" className="back-link">
        ← Back to catalog
      </Link>
      <div className="product">
        <div className="product__main">
          <ProductGallery images={item.images} title={item.title} />
          <p className="eyebrow product__category">{item.category?.name ?? 'Uncategorized'}</p>
          <h1>{item.title}</h1>
          <p className="product__description">{item.description}</p>
        </div>

        <aside className="product__panel">
          <PriceTag priceCents={item.priceCents} size="lg" />
          <p className={`product__stock ${outOfStock ? 'product__stock--out' : ''}`}>
            {outOfStock ? 'Out of stock' : `${item.stock} in stock`}
          </p>

          <div className="product__buy">
            <label className="field">
              <span>Quantity</span>
              <input
                type="number"
                min={1}
                max={item.stock}
                value={quantity}
                disabled={outOfStock}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                className="qty-input"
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
        </aside>
      </div>
    </article>
  );
}
