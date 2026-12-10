'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getCart, setQty, removeFromCart } from '@/lib/cart';
import { fmtMXN } from '@/lib/money';
type Row = { product_id: string; name: string; price: number; compare_at_price: number | null; stock: number; image: string; quantity: number };
export default function Carrito() {
  const [rows, setRows] = useState<Row[]>([]); const [coupon, setCoupon] = useState(''); const [totals, setTotals] = useState<any>(null); const [err, setErr] = useState(''); const [loading, setLoading] = useState(true);
  async function load() {
    const cart = getCart(); if (!cart.length) { setRows([]); setTotals(null); setLoading(false); return; }
    try {
      const res = await fetch('/api/checkout/quote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items: cart, coupon: coupon || null }) });
      const j = await res.json(); if (!res.ok) { setErr(j.error ?? 'Error al cotizar'); setLoading(false); return; } setErr(''); setTotals(j.totals);
      setRows(j.totals.items.map((i: any) => ({ product_id: i.product_id, name: i.name, price: i.price, compare_at_price: i.compare_at_price, stock: i.stock, image: '', quantity: i.quantity })));
    } catch { setErr('No se pudo cargar tu carrito. Revisa tu conexión e inténtalo de nuevo.'); }
    setLoading(false);
  }
  useEffect(() => { load(); }, []);
  return (<main className="max-w-4xl mx-auto px-4 py-6"><h1 className="text-2xl font-black">Tu carrito</h1>
    {err && <p className="bg-red-100 text-red-800 p-3 rounded-xl mt-4">{err}</p>}
    {loading ? <p className="mt-6">Cargando tu carrito…</p> :
    !rows.length && !totals ? <p className="mt-6">Tu carrito está vacío. <Link href="/catalogo" className="text-[#D92332] font-bold">Ver catálogo →</Link></p> : <>
      {rows.map(r => <div key={r.product_id} className="card p-4 mt-3 flex items-center gap-3"><div className="flex-1"><p className="font-bold">{r.name}</p><p className="text-[#D92332] font-black">{fmtMXN(r.price)}</p></div>
        <input type="number" min={1} max={r.stock} value={r.quantity} onChange={e => { setQty(r.product_id, Number(e.target.value)); load(); }} className="input w-20" />
        <button onClick={() => { removeFromCart(r.product_id); load(); }} className="text-red-600 font-bold">Eliminar</button></div>)}
      <div className="flex gap-2 mt-4"><input value={coupon} onChange={e => setCoupon(e.target.value.toUpperCase())} placeholder="Cupón (ej. LIQUIDA10)" className="input flex-1" /><button onClick={load} className="btn-orange">Aplicar</button></div>
      {totals && <div className="card p-5 mt-4 space-y-1">
        <p className="flex justify-between"><span>Subtotal</span><b>{fmtMXN(totals.subtotal)}</b></p>
        {totals.product_discount > 0 && <p className="flex justify-between text-green-700"><span>Ahorro vs. precio anterior (ya aplicado)</span><b>{fmtMXN(totals.product_discount)}</b></p>}
        {totals.coupon_discount > 0 && <p className="flex justify-between text-green-700"><span>Cupón {totals.coupon_code}</span><b>-{fmtMXN(totals.coupon_discount)}</b></p>}
        <p className="flex justify-between"><span>Envío {totals.free_shipping ? '(gratis)' : ''}</span><b>{totals.shipping === 0 ? 'Gratis' : fmtMXN(totals.shipping)}</b></p>
        <p className="flex justify-between text-xl font-black border-t pt-2"><span>Total</span><span>{fmtMXN(totals.total)}</span></p>
        <Link href="/checkout" className="btn-primary block mt-3">Ir a pagar →</Link>
      </div>}
    </>}
  </main>);
}
