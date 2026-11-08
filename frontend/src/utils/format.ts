export 
/** Prices are stored in cents (99 = 0.99 EUR) to avoid decimal rounding errors with money; convert only when showing them. */
function formatPrice(cents: number): string {
  return `${(cents / 100).toFixed(2)} €`;
}

