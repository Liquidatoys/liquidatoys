'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getCart, clearCart } from '@/lib/cart';
import { fmtMXN } from '@/lib/money';
import { QR_PAYMENT_PLACES } from '@/lib/payment-details';

export default function Checkout() {
  const [f, setF] = useState({ full_name: '', email: '', phone: '', postal_code: '', state: '', city: '', neighborhood: '', street: '', exterior: '', interior: '', notes: '', coupon: '' });
  const [paymentMethod, setPaymentMethod] = useState<'efectivo' | 'credito'>('efectivo');
  const [msg, setMsg] = useState(''); const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState<any>(null); const [summaryLoading, setSummaryLoading] = useState(true); const [cartEmpty, setCartEmpty] = useState(false);
  const creditEligible = !!(summary && Number(summary.total) > 5000);
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  async function loadSummary(couponCode: string) {
    const items = getCart();
    if (!items.length) { setCartEmpty(true); setSummary(null); setSummaryLoading(false); return; }
    setCartEmpty(false);
    try {
      const res = await fetch('/api/checkout/quote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items, coupon: couponCode || null }) });
      const j = await res.json(); if (res.ok) setSummary(j.totals);
    } catch { /* el resumen se reintenta al confirmar; el servidor vuelve a cotizar */ }
    setSummaryLoading(false);
  }
  useEffect(() => { loadSummary(''); }, []);
  useEffect(() => { const t = setTimeout(() => loadSummary(f.coupon), 600); return () => clearTimeout(t); }, [f.coupon]);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setLoading(true); setMsg('');
    const items = getCart(); if (!items.length) { setMsg('Tu carrito está vacío.'); setLoading(false); return; }
    if (paymentMethod === 'credito') {
      if (!creditEligible) { setMsg('El Crédito Liquidatoys solo está disponible para compras mayores a $5,000.'); setLoading(false); return; }
      try { sessionStorage.setItem('lq_credit_checkout', JSON.stringify({ ...f })); } catch {}
      window.location.href = '/credito';
      return;
    }
    const res = await fetch('/api/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...f, items, coupon: f.coupon || null, payment_method: paymentMethod }) });
    const j = await res.json(); setLoading(false);
    if (!res.ok) { setMsg(j.error ?? 'No se pudo crear el pedido'); return; }
    clearCart();
    window.location.href = `/pedido/${j.folio}?email=${encodeURIComponent(f.email)}`;
  }
  return (<main className="max-w-2xl mx-auto px-4 py-6"><h1 className="text-2xl font-black">Checkout — compra como invitado</h1>
    <p className="text-sm text-gray-600 mt-1">No necesitas crear cuenta. Verificamos la disponibilidad antes de confirmar tu pedido.</p>
    {summaryLoading ? <p className="mt-4 text-gray-600">Cargando tu pedido…</p> :
    cartEmpty ? <p className="mt-4">Tu carrito está vacío. <Link href="/catalogo" className="text-[#D92332] font-bold">Ver catálogo →</Link></p> :
    summary && <div className="card p-5 mt-4 space-y-1">
      <p className="font-black text-lg">Resumen de tu pedido</p>
      {summary.items.map((i: any) => <p key={i.product_id} className="flex justify-between text-sm"><span>{i.name} × {i.quantity}</span><b>{fmtMXN(i.line_total)}</b></p>)}
      <p className="flex justify-between border-t pt-2"><span>Subtotal</span><b>{fmtMXN(summary.subtotal)}</b></p>
      {summary.coupon_discount > 0 && <p className="flex justify-between text-green-700"><span>Cupón {summary.coupon_code}</span><b>-{fmtMXN(summary.coupon_discount)}</b></p>}
      <p className="flex justify-between"><span>Envío {summary.free_shipping ? '(gratis)' : ''}</span><b>{summary.shipping === 0 ? 'Gratis' : fmtMXN(summary.shipping)}</b></p>
      <p className="flex justify-between text-xl font-black border-t pt-2"><span>Total a pagar</span><span>{fmtMXN(summary.total)}</span></p>
    </div>}
    <form onSubmit={submit} className="card p-5 mt-4 space-y-3">
      <label><span className="label">Nombre completo *</span><input required className="input" value={f.full_name} onChange={set('full_name')} /></label>
      <div className="grid grid-cols-2 gap-3">
        <label><span className="label">Correo *</span><input required type="email" className="input" value={f.email} onChange={set('email')} /></label>
        <label><span className="label">Teléfono *</span><input required className="input" value={f.phone} onChange={set('phone')} /></label>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <label><span className="label">Código postal *</span><input required pattern="\d{5}" className="input" value={f.postal_code} onChange={set('postal_code')} /></label>
        <label><span className="label">Estado *</span><input required className="input" value={f.state} onChange={set('state')} /></label>
        <label><span className="label">Municipio *</span><input required className="input" value={f.city} onChange={set('city')} /></label>
        <label><span className="label">Colonia *</span><input required className="input" value={f.neighborhood} onChange={set('neighborhood')} /></label>
      </div>
      <label><span className="label">Calle *</span><input required className="input" value={f.street} onChange={set('street')} /></label>
      <div className="grid grid-cols-2 gap-3">
        <label><span className="label">Núm. exterior *</span><input required className="input" value={f.exterior} onChange={set('exterior')} /></label>
        <label><span className="label">Núm. interior</span><input className="input" value={f.interior} onChange={set('interior')} /></label>
      </div>
      <label><span className="label">Referencias de entrega</span><textarea className="input" value={f.notes} onChange={set('notes')} /></label>
      <div><label><span className="label">Cupón (opcional)</span><input className="input" value={f.coupon} onChange={set('coupon')} placeholder="LIQUIDA10" /></label>
      {summary?.coupon_code && <p className="text-green-700 font-bold mt-1">✅ Cupón aplicado, el descuento se verá reflejado al momento de pagar.</p>}
      {f.coupon.trim().length >= 4 && summary && !summary.coupon_code && <p className="text-red-600 font-bold mt-1">Ese cupón no es válido.</p>}</div>
      <div>
        <span className="label">Método de pago *</span>
        <div className="space-y-2 mt-1">
          {/* Tarjeta por Mercado Pago: temporalmente no disponible, sin resaltar, en gris e inhabilitada. */}
          <div className="flex gap-3 p-3 rounded-xl border-2 border-gray-200 bg-gray-100 opacity-60 cursor-not-allowed">
            <input type="radio" name="payment_method" disabled className="mt-1" />
            <span><b className="text-gray-500">💳 Con tarjeta</b><br /><span className="text-sm text-gray-500">Crédito o débito por Mercado Pago.</span><br /><span className="text-sm font-black text-gray-600">TEMPORALMENTE NO DISPONIBLE</span><br /><span className="text-sm text-gray-500">Estamos trabajando para solucionarlo.</span></span>
          </div>
          <label className={`flex gap-3 p-3 rounded-xl border-2 cursor-pointer ${paymentMethod === 'efectivo' ? 'border-[#D92332] bg-red-50' : 'border-gray-200 bg-white'}`}>
            <input type="radio" name="payment_method" checked={paymentMethod === 'efectivo'} onChange={() => setPaymentMethod('efectivo')} className="mt-1" />
            <span><b>🏪 Pago en efectivo con QR</b><br /><span className="text-sm text-gray-600">Paga en caja mostrando un código QR (Arcus Pay/Tapi Pay). Al confirmar tu pedido te mostramos el código para pagar.</span>
              {paymentMethod === 'efectivo' && (
                <span className="block mt-2 bg-white p-2 rounded-lg text-sm">{QR_PAYMENT_PLACES.map(p => <span key={p.name} className="block">{p.name} — ${p.commission}.00 de comisión en tienda</span>)}</span>
              )}
            </span>
          </label>
          {creditEligible ? (
            <label className={`flex gap-3 p-3 rounded-xl border-2 cursor-pointer ${paymentMethod === 'credito' ? 'border-[#D92332] bg-red-50' : 'border-gray-200 bg-white'}`}>
              <input type="radio" name="payment_method" checked={paymentMethod === 'credito'} onChange={() => setPaymentMethod('credito')} className="mt-1" />
              <span><b>💳 Crédito Liquidatoys</b><br /><span className="text-sm text-gray-600">Compra en hasta 12 meses sin tarjeta de crédito.</span><br /><span className="text-sm text-gray-600">(Solo disponible para compras mayores a $5,000)</span></span>
            </label>
          ) : (
            <div className="flex gap-3 p-3 rounded-xl border-2 border-gray-200 bg-gray-100 opacity-60 cursor-not-allowed">
              <input type="radio" name="payment_method" disabled className="mt-1" />
              <span><b className="text-gray-500">💳 Crédito Liquidatoys</b><br /><span className="text-sm text-gray-500">Compra en hasta 12 meses sin tarjeta de crédito.</span><br /><span className="text-sm text-gray-500">(Solo disponible para compras mayores a $5,000)</span></span>
            </div>
          )}
        </div>
      </div>
      {msg && <p className="bg-red-100 text-red-800 p-3 rounded-xl">{msg}</p>}
      <button disabled={loading} className="btn-primary">{loading ? 'Creando pedido…' : paymentMethod === 'credito' ? 'Solicitar Crédito Liquidatoys' : 'Confirmar pedido y ver código de pago'}</button>
      <p className="text-xs text-gray-500">Tu pago puede tardar hasta 15min en verse reflejado</p>
    </form></main>);
}
