'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getCart, setQty, removeFromCart, clearCart } from '@/lib/cart';
import { fmtMXN } from '@/lib/money';
type Row = { product_id: string; name: string; price: number; compare_at_price: number | null; stock: number; image: string; quantity: number };
export default function Carrito() {
  const [rows, setRows] = useState<Row[]>([]); const [coupon, setCoupon] = useState(''); const [totals, setTotals] = useState<any>(null); const [err, setErr] = useState(''); const [loading, setLoading] = useState(true);
  const [badItems, setBadItems] = useState<{ product_id: string; error: string }[]>([]);
  async function quote(items: any[]) {
    const res = await fetch('/api/checkout/quote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items, coupon: coupon || null }) });
    return { ok: res.ok, j: await res.json() };
  }
  async function load() {
    const cart = getCart(); if (!cart.length) { setRows([]); setTotals(null); setBadItems([]); setErr(''); setLoading(false); return; }
    try {
      const { ok, j } = await quote(cart);
      if (!ok) {
        // Algún producto ya no tiene stock suficiente o ya no está disponible:
        // cotizar uno por uno para señalar cuáles hay que quitar, en vez de
        // dejar el carrito atorado sin salida.
        const bad: { product_id: string; error: string }[] = [];
        for (const it of cart) {
          const r = await quote([it]);
          if (!r.ok) bad.push({ product_id: it.product_id, error: String(r.j.error ?? 'Producto no disponible') });
        }
        setBadItems(bad); setRows([]); setTotals(null);
        setErr(bad.length ? '' : (j.error ?? 'Error al cotizar'));
        setLoading(false); return;
      }
      setErr(''); setBadItems([]); setTotals(j.totals);
      setRows(j.totals.items.map((i: any) => ({ product_id: i.product_id, name: i.name, price: i.price, compare_at_price: i.compare_at_price, stock: i.stock, image: '', quantity: i.quantity })));
    } catch { setErr('No se pudo cargar tu carrito. Revisa tu conexión e inténtalo de nuevo.'); }
    setLoading(false);
  }
  useEffect(() => { load(); }, []);
  return (<main className="max-w-4xl mx-auto px-4 py-6"><h1 className="text-2xl font-black">Tu carrito</h1>
    {err && <p className="bg-red-100 text-red-800 p-3 rounded-xl mt-4">{err}</p>}
    {badItems.length > 0 && <div className="bg-yellow-100 p-4 rounded-xl mt-4">
      <p className="font-black">Algunos productos de tu carrito ya no están disponibles en la cantidad elegida:</p>
      {badItems.map(b => <p key={b.product_id} className="flex items-center justify-between gap-3 mt-2 text-sm"><span>{b.error.includes('no disponible:') ? 'Un producto ya no está disponible.' : b.error}</span>
        <button onClick={() => { removeFromCart(b.product_id); setLoading(true); load(); }} className="text-red-600 font-bold whitespace-nowrap">Quitar del carrito</button></p>)}
      <p className="text-sm mt-3">Quítalos para ver tu carrito y seguir con tu compra, o <button onClick={() => { clearCart(); setLoading(true); load(); }} className="text-red-600 font-bold">vacía todo el carrito</button>.</p>
    </div>}
    {loading ? <p className="mt-6">Cargando tu carrito…</p> :
    !rows.length && !totals && !badItems.length ? <p className="mt-6">Tu carrito está vacío. <Link href="/catalogo" className="text-[#D92332] font-bold">Ver catálogo →</Link></p> :
    rows.length ? <>
      {rows.map(r => <div key={r.product_id} className="card p-4 mt-3 flex items-center gap-3"><div className="flex-1"><p className="font-bold">{r.name}</p><p className="text-[#D92332] font-black">{fmtMXN(r.price)}</p></div>
        <input type="number" min={1} max={r.stock} value={r.quantity} onChange={e => { setQty(r.product_id, Number(e.target.value)); load(); }} className="input w-20" />
        <button onClick={() => { removeFromCart(r.product_id); load(); }} className="text-red-600 font-bold">Eliminar</button></div>)}
      <div className="flex gap-2 mt-4"><input value={coupon} onChange={e => setCoupon(e.target.value.toUpperCase())} placeholder="Cupón (ej. LIQUIDA10)" className="input flex-1" /><button onClick={load} className="btn-orange">Aplicar</button></div>
      {totals?.coupon_code && <p className="text-green-700 font-bold mt-2">✅ Cupón aplicado, el descuento se verá reflejado al momento de pagar.</p>}
      {coupon.trim().length >= 4 && totals && !totals.coupon_code && <p className="text-red-600 font-bold mt-2">Ese cupón no es válido.</p>}
      {totals && <div className="card p-5 mt-4 space-y-1">
        <p className="flex justify-between"><span>Subtotal</span><b>{fmtMXN(totals.subtotal)}</b></p>
        {totals.product_discount > 0 && <p className="flex justify-between text-green-700"><span>Ahorro vs. precio anterior (ya aplicado)</span><b>{fmtMXN(totals.product_discount)}</b></p>}
        {totals.coupon_discount > 0 && <p className="flex justify-between text-green-700"><span>Cupón {totals.coupon_code}</span><b>-{fmtMXN(totals.coupon_discount)}</b></p>}
        <p className="flex justify-between"><span>Envío {totals.free_shipping ? '(gratis)' : ''}</span><b>{totals.shipping === 0 ? 'Gratis' : fmtMXN(totals.shipping)}</b></p>
        <p className="flex justify-between text-xl font-black border-t pt-2"><span>Total</span><span>{fmtMXN(totals.total)}</span></p>
        <Link href="/checkout" className="btn-primary block mt-3">Ir a pagar →</Link>
      </div>}
    </> : null}
  </main>);
}
