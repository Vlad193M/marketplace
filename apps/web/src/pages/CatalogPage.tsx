import { useSearchParams } from 'react-router-dom';
import { Link } from 'react-router-dom';
import type { ProductQuery, ProductSort } from '@marketplace/shared';
import { useCatalog, useCategories } from '../api/products';
import { getErrorMessage } from '../api/client';
import { useDebouncedValue } from '../lib/useDebouncedValue';
import { resolveImageUrl } from '../lib/images';
import { Loading, ErrorState, EmptyState } from '../components/states';
import { PriceTag } from '../components/PriceTag';

// A small page size so pagination is visible against the seeded catalog.
const PAGE_SIZE = 6;

const SORT_LABELS: Record<ProductSort, string> = {
  newest: 'Newest',
  priceAsc: 'Price: low to high',
  priceDesc: 'Price: high to low',
};

/** Parses a price entered in whole/decimal currency units into integer cents. */
function toCents(value: string): number | undefined {
  if (!value.trim()) return undefined;
  const amount = Number(value);
  return Number.isFinite(amount) && amount >= 0 ? Math.round(amount * 100) : undefined;
}

export function CatalogPage() {
  // The URL query string is the single source of truth, so every filter state
  // is shareable and survives the back/forward buttons.
  const [searchParams, setSearchParams] = useSearchParams();
  const categories = useCategories();

  const q = searchParams.get('q') ?? '';
  const categoryId = searchParams.get('categoryId') ?? '';
  const minPrice = searchParams.get('minPrice') ?? '';
  const maxPrice = searchParams.get('maxPrice') ?? '';
  const inStock = searchParams.get('inStock') === 'true';
  const sortBy = (searchParams.get('sortBy') as ProductSort | null) ?? 'newest';
  const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1);

  /** Updates one filter param. Text inputs replace history (no spammy entries
   * while typing); discrete controls push so the back button steps through them.
   * Any change other than paging returns to page 1. */
  const setParam = (key: string, value: string | null, replace = false) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value === null || value === '') next.delete(key);
        else next.set(key, value);
        if (key !== 'page') next.delete('page');
        return next;
      },
      { replace },
    );
  };

  // Debounce only the values that feed the network query; the inputs themselves
  // stay in instant sync with the URL.
  const debouncedQ = useDebouncedValue(q, 350);
  const debouncedMin = useDebouncedValue(minPrice, 350);
  const debouncedMax = useDebouncedValue(maxPrice, 350);

  const filters: Partial<ProductQuery> = {
    q: debouncedQ || undefined,
    categoryId: categoryId || undefined,
    minPriceCents: toCents(debouncedMin),
    maxPriceCents: toCents(debouncedMax),
    inStock: inStock || undefined,
    sortBy,
    page,
    pageSize: PAGE_SIZE,
  };

  const products = useCatalog(filters);

  const hasFilters = Boolean(q || categoryId || minPrice || maxPrice || inStock);
  const total = products.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>The catalog</h1>
          <p className="page-head__lead">
            Goods from independent sellers, every price plainly tagged.
          </p>
        </div>
      </div>

      <form className="catalog-filters" role="search" onSubmit={(e) => e.preventDefault()}>
        <label className="filter catalog-filters__search">
          <span>Search</span>
          <input
            type="search"
            placeholder="Search products…"
            value={q}
            onChange={(e) => setParam('q', e.target.value, true)}
          />
        </label>

        <label className="filter">
          <span>Category</span>
          <select value={categoryId} onChange={(e) => setParam('categoryId', e.target.value)}>
            <option value="">All categories</option>
            {categories.data?.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>

        <label className="filter">
          <span>Sort</span>
          <select value={sortBy} onChange={(e) => setParam('sortBy', e.target.value)}>
            {(Object.keys(SORT_LABELS) as ProductSort[]).map((value) => (
              <option key={value} value={value}>
                {SORT_LABELS[value]}
              </option>
            ))}
          </select>
        </label>

        <fieldset className="filter price-range">
          <span>Price</span>
          <div className="price-range__inputs">
            <input
              type="number"
              min={0}
              step="0.01"
              placeholder="Min"
              aria-label="Minimum price"
              value={minPrice}
              onChange={(e) => setParam('minPrice', e.target.value, true)}
            />
            <span aria-hidden="true">–</span>
            <input
              type="number"
              min={0}
              step="0.01"
              placeholder="Max"
              aria-label="Maximum price"
              value={maxPrice}
              onChange={(e) => setParam('maxPrice', e.target.value, true)}
            />
          </div>
        </fieldset>

        <label className="filter field--inline catalog-filters__toggle">
          <input
            type="checkbox"
            checked={inStock}
            onChange={(e) => setParam('inStock', e.target.checked ? 'true' : null)}
          />
          <span>In stock only</span>
        </label>

        {hasFilters && (
          <button type="button" className="btn btn--ghost" onClick={() => setSearchParams({})}>
            Clear filters
          </button>
        )}
      </form>

      {products.isLoading ? (
        <Loading label="Loading products…" />
      ) : products.isError ? (
        <ErrorState message={getErrorMessage(products.error, 'Could not load products')} />
      ) : !products.data || products.data.items.length === 0 ? (
        <EmptyState message="No products match your search.">
          {hasFilters && (
            <button type="button" className="btn btn--ghost" onClick={() => setSearchParams({})}>
              Clear filters
            </button>
          )}
        </EmptyState>
      ) : (
        <>
          <p className="catalog-count">
            {total} {total === 1 ? 'product' : 'products'}
            {products.isFetching ? ' · updating…' : ''}
          </p>
          <ul className="grid">
            {products.data.items.map((product) => (
              <li key={product.id} className="card">
                <Link to={`/products/${product.id}`} className="card__link">
                  <div className="card__media">
                    {product.coverImageUrl ? (
                      <img
                        src={resolveImageUrl(product.coverImageUrl)}
                        alt=""
                        loading="lazy"
                        className="card__image"
                      />
                    ) : (
                      <span className="card__image card__image--empty">No photo</span>
                    )}
                    {/* The hangtag hangs off the photo — the signature, kept. */}
                    <div className="card__tag">
                      <PriceTag priceCents={product.priceCents} />
                    </div>
                  </div>
                  <p className="eyebrow card__category">
                    {product.category?.name ?? 'Uncategorized'}
                  </p>
                  <h3 className="card__title">{product.title}</h3>
                  <p className={`card__stock ${product.stock === 0 ? 'card__stock--out' : ''}`}>
                    {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
                  </p>
                </Link>
              </li>
            ))}
          </ul>

          {pageCount > 1 && (
            <nav className="pagination" aria-label="Catalog pages">
              <button
                type="button"
                className="btn btn--ghost"
                disabled={page <= 1}
                onClick={() => setParam('page', String(page - 1))}
              >
                ← Previous
              </button>
              <span className="pagination__status">
                Page {page} of {pageCount}
              </span>
              <button
                type="button"
                className="btn btn--ghost"
                disabled={page >= pageCount}
                onClick={() => setParam('page', String(page + 1))}
              >
                Next →
              </button>
            </nav>
          )}
        </>
      )}
    </section>
  );
}
