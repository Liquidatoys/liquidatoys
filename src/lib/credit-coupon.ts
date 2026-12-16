// Cupón especial de Crédito Liquidatoys: ENG250 deja el enganche en
// $250 MXN por cada producto mayor a $5,000 (en vez del 10% del total).
// No es descuento al precio: el resto se financia en los pagos.
export const ENG250_CODE = 'ENG250';
export const ENG250_AMOUNT = 250;

export function creditDownPayment(
  total: number,
  items: { price: number; quantity: number }[],
  coupon?: string | null
): { downPayment: number; eligibleUnits: number; couponApplied: boolean } {
  const eligibleUnits = items
    .filter(i => Number(i.price) > 5000)
    .reduce((s, i) => s + Number(i.quantity), 0);
  const couponApplied = String(coupon ?? '').toUpperCase().trim() === ENG250_CODE && eligibleUnits > 0;
  const downPayment = couponApplied
    ? Math.min(ENG250_AMOUNT * eligibleUnits, total)
    : Math.round(total * 0.10 * 100) / 100;
  return { downPayment, eligibleUnits, couponApplied };
}
