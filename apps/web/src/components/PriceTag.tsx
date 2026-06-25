import { formatPrice } from '../lib/format';

/** The signature element: a price rendered as a physical hangtag (notched
 * corner + punched hole), with the amount set in the mono "ledger" face.
 * Used on catalog cards (default) and the product page (`size="lg"`). */
export function PriceTag({ priceCents, size = 'md' }: { priceCents: number; size?: 'md' | 'lg' }) {
  return <span className={`tag ${size === 'lg' ? 'tag--lg' : ''}`}>{formatPrice(priceCents)}</span>;
}
