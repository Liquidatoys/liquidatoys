// Carrito en localStorage (cliente). Los totales SIEMPRE se recalculan en el servidor.
export type CartItem = { product_id: string; variant_id?: string | null; quantity: number };
const KEY = 'lq_cart_v1';
export function getCart(): CartItem[] { try { return JSON.parse(localStorage.getItem(KEY) ?? '[]'); } catch { return []; } }
export function saveCart(c: CartItem[]) { localStorage.setItem(KEY, JSON.stringify(c)); window.dispatchEvent(new Event('lq-cart')); }
export function addToCart(item: CartItem) { const c = getCart(); const i = c.findIndex(x => x.product_id === item.product_id && (x.variant_id ?? null) === (item.variant_id ?? null)); if (i >= 0) c[i].quantity = Math.min(99, c[i].quantity + item.quantity); else c.push(item); saveCart(c); }
export function setQty(product_id: string, qty: number) { let c = getCart(); if (qty <= 0) c = c.filter(x => x.product_id !== product_id); else c = c.map(x => x.product_id === product_id ? { ...x, quantity: qty } : x); saveCart(c); }
export function removeFromCart(product_id: string) { saveCart(getCart().filter(x => x.product_id !== product_id)); }
export function clearCart() { saveCart([]); }
export function cartCount() { return getCart().reduce((s, i) => s + i.quantity, 0); }
