// Enganche del Crédito Liquidatoys:
// - Promo PS5: si el carrito trae alguna PlayStation 5, el pago inicial es
//   de $250 MXN por cada producto del carrito, sin necesidad de cupón.
// - Cupón ENG250: $250 MXN por cada producto mayor a $5,000.
// - Normal: 10% del total.
// No es descuento al precio: el resto se financia en los pagos.
export const ENG250_CODE = 'ENG250';
export const ENG250_AMOUNT = 250;

export function creditDownPayment(
  total: number,
  items: { price: number; quantity: number; name?: string }[],
  coupon?: string | null
): { downPayment: number; eligibleUnits: number; couponApplied: boolean; ps5Promo: boolean } {
  const eligibleUnits = items
    .filter(i => Number(i.price) > 5000)
    .reduce((s, i) => s + Number(i.quantity), 0);
  const totalUnits = items.reduce((s, i) => s + Number(i.quantity), 0);
  const ps5Promo = items.some(i => /play\s?station\s?5|\bps5\b/i.test(String(i.name ?? '')));
  const couponApplied = String(coupon ?? '').toUpperCase().trim() === ENG250_CODE && eligibleUnits > 0;
  const downPayment = ps5Promo
    ? Math.min(ENG250_AMOUNT * totalUnits, total)
    : couponApplied
      ? Math.min(ENG250_AMOUNT * eligibleUnits, total)
      : Math.round(total * 0.10 * 100) / 100;
  return { downPayment, eligibleUnits, couponApplied, ps5Promo };
}
