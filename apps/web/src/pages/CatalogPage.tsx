import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useProducts, useCategories } from '../api/products';
import { getErrorMessage } from '../api/client';
import { formatPrice } from '../lib/format';
import { Loading, ErrorState, EmptyState } from '../components/states';

export function CatalogPage() {
  const [categoryId, setCategoryId] = useState<string>('');
  const categories = useCategories();
  const products = useProducts(categoryId || undefined);

  return (
    <section>
      <div className="page-head">
        <h1>Catalog</h1>
        <label className="filter">
          <span>Category</span>
          <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            <option value="">All categories</option>
            {categories.data?.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {products.isLoading ? (
        <Loading label="Loading products…" />
      ) : products.isError ? (
        <ErrorState message={getErrorMessage(products.error, 'Could not load products')} />
      ) : !products.data || products.data.length === 0 ? (
        <EmptyState message="No products found in this category." />
      ) : (
        <ul className="grid">
          {products.data.map((product) => (
            <li key={product.id} className="card">
              <Link to={`/products/${product.id}`} className="card__link">
                <h3 className="card__title">{product.title}</h3>
                <p className="card__category">{product.category?.name ?? 'Uncategorized'}</p>
                <p className="card__price">{formatPrice(product.priceCents)}</p>
                <p className={`card__stock ${product.stock === 0 ? 'card__stock--out' : ''}`}>
                  {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
