import { supabaseAdmin } from './supabase-server';

export type CartInputItem = { product_id: string; variant_id?: string | null; quantity: number };
export type PricedItem = CartInputItem & {
  name: string; price: number; cost: number; compare_at_price: number | null;
  stock: number; line_total: number; line_discount: number;
};
export type CartTotals = {
  items: PricedItem[]; subtotal: number; product_discount: number;
  coupon_code: string | null; coupon_discount: number;
  shipping: number; free_shipping: boolean; total: number;
};
const FREE_MIN = Number(process.env.FREE_SHIPPING_MIN ?? 999);
const FLAT = Number(process.env.FLAT_SHIPPING_MX ?? 99);

/** Recalcula TODO en el servidor a partir de precios/costos reales en BD.
 *  Nunca confiar en subtotal/total enviados por el navegador. */
export async function priceCart(items: CartInputItem[], couponCode?: string | null): Promise<CartTotals> {
  const db = supabaseAdmin();
  const priced: PricedItem[] = [];
  for (const it of items) {
    if (!it.product_id || it.quantity < 1 || it.quantity > 99) throw new Error('Cantidad inválida');
    const { data: p, error } = await db.from('products').select('id,name,price,compare_at_price,cost_price,stock,is_active').eq('id', it.product_id).single();
    if (error || !p || !p.is_active) throw new Error(`Producto no disponible: ${it.product_id}`);
    if (p.stock < it.quantity) throw new Error(`Stock insuficiente para ${p.name} (disponibles: ${p.stock})`);
    let price = Number(p.price);
    if (it.variant_id) {
      const { data: v } = await db.from('product_variants').select('price_adjustment,stock').eq('id', it.variant_id).eq('product_id', it.product_id).single();
      if (!v) throw new Error('Variante no válida');
      if (Number(v.stock) < it.quantity) throw new Error(`Stock insuficiente en variante de ${p.name}`);
      price += Number(v.price_adjustment ?? 0);
    }
    const compare = p.compare_at_price ? Number(p.compare_at_price) : null;
    const line_total = price * it.quantity;
    const line_discount = compare && compare > price ? (compare - price) * it.quantity : 0;
    priced.push({ ...it, name: p.name, price, cost: Number(p.cost_price), compare_at_price: compare, stock: Number(p.stock), line_total, line_discount });
  }
  const subtotal = priced.reduce((s, i) => s + i.line_total, 0);
  const product_discount = priced.reduce((s, i) => s + i.line_discount, 0);
  let coupon_discount = 0; let coupon_code: string | null = null;
  if (couponCode) {
    const { data: c } = await db.from('coupons').select('*').eq('code', couponCode.toUpperCase().trim()).eq('is_active', true).single();
    if (c && (!c.valid_from || new Date(c.valid_from) <= new Date()) && (!c.valid_until || new Date(c.valid_until) >= new Date()) && subtotal >= Number(c.min_purchase ?? 0)) {
      coupon_code = c.code;
      coupon_discount = c.discount_type === 'percent' ? Math.round(subtotal * Number(c.discount_value) / 100 * 100) / 100 : Math.min(Number(c.discount_value), subtotal);
    }
  }
  const afterDiscount = subtotal - coupon_discount;
  const free_shipping = afterDiscount >= FREE_MIN || afterDiscount === 0;
  const shipping = priced.length === 0 || free_shipping ? 0 : FLAT;
  return { items: priced, subtotal, product_discount, coupon_code, coupon_discount, shipping, free_shipping, total: Math.max(0, afterDiscount + shipping) };
}

export function quoteShippingByCp(cp: string, subtotalAfterDiscount: number) {
  if (!/^\d{5}$/.test(cp)) return { ok: false, message: 'Código postal inválido (5 dígitos)' };
  // Sin integración de paquetería configurada: tarifa plana manual + gratis por monto.
  // La estructura para Estafeta/DHL/FedEx está en src/lib/shipping.ts (cotizar()).
  const free = subtotalAfterDiscount >= FREE_MIN;
  return { ok: true, free_shipping: free, shipping: free ? 0 : FLAT, provider: 'manual', note: 'Tarifa plana manual. Sin cotización en vivo de paquetería.' };
}
