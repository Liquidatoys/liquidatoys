export const fmtMXN = (n: number) =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n);
// Pesos a centavos enteros para evitar errores de punto flotante.
export const toCents = (mxn: number) => Math.round(mxn * 100);
export const fromCents = (cents: number) => cents / 100;
export const discountPct = (price: number, compareAt?: number | null) =>
  compareAt && compareAt > price ? Math.round((1 - price / compareAt) * 100) : 0;
