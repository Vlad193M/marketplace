/** Formats an integer number of cents as a USD price string, e.g. 7999 -> "$79.99". */
export function formatPrice(cents: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
}

/** Formats an ISO timestamp as a readable local date-time. */
export function formatDate(iso: string): string {
  return new Date(iso).toLocaleString();
}
