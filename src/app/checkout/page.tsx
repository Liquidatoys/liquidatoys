'use client';
import { useEffect, useState } from 'react';
import { getCart, clearCart } from '@/lib/cart';
import { fmtMXN } from '@/lib/money';
import CopyText from '@/components/CopyText';
import { CASH_ACCOUNT, CASH_ACCOUNT_NAME, CASH_PLACES } from '@/lib/payment-details';

export default function Checkout() {
  const [f, setF] = useState({ full_name: '', email: '', phone: '', postal_code: '', state: '', city: '', neighborhood: '', street: '', exterior: '', interior: '', notes: '', coupon: '' });
  const [paymentMethod, setPaymentMethod] = useState<'efectivo'>('efectivo');
  const [msg, setMsg] = useState(''); const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState<any>(null); const [summaryLoading, setSummaryLoading] = useState(true);
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  useEffect(() => {
    let alive = true;
    const t = setTimeout(async () => {
      const items = getCart();
      if (!items.length) { if (alive) { setSummary(null); setSummaryLoading(false); } return; }
      const res = await fetch('/api/checkout/quote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items, coupon: f.coupon || null }) });
      const j = await res.json();
      if (alive) { setSummary(res.ok ? j.totals : null); if (!res.ok) setMsg(j.error ?? 'No se pudo cargar tu pedido'); setSummaryLoading(false); }
    }, 400);
    return () => { alive = false; clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f.coupon]);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setLoading(true); setMsg('');
    const items = getCart(); if (!items.length) { setMsg('Tu carrito está vacío.'); setLoading(false); return; }
    const res = await fetch('/api/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...f, items, coupon: f.coupon || null, payment_method: paymentMethod }) });
    const j = await res.json(); setLoading(false);
    if (!res.ok) { setMsg(j.error ?? 'No se pudo crear el pedido'); return; }
    clearCart();
    window.location.href = `/pedido/${j.folio}?email=${encodeURIComponent(f.email)}`;
  }
  return (<main className="max-w-2xl mx-auto px-4 py-6"><h1 className="text-2xl font-black">Checkout — compra como invitado</h1>
    <p className="text-sm text-gray-600 mt-1">No necesitas crear cuenta. El total se recalcula en el servidor y se verifica el stock antes de confirmar.</p>
    <div className="card p-4 mt-4">
      <p className="font-black">Tu pedido</p>
      {summaryLoading ? <p className="text-sm text-gray-600 mt-2">Cargando tu pedido…</p> : !summary ? <p className="text-sm text-gray-600 mt-2">Tu carrito está vacío.</p> : <>
        {summary.items.map((i: any) => <p key={i.product_id} className="flex justify-between py-1 text-sm"><span>{i.quantity} × {i.name}</span><b>{fmtMXN(Number(i.line_total))}</b></p>)}
        <p className="flex justify-between text-sm"><span>Subtotal</span><b>{fmtMXN(Number(summary.subtotal))}</b></p>
        {Number(summary.product_discount) > 0 && <p className="flex justify-between text-sm text-green-700"><span>Descuento por ofertas</span><b>-{fmtMXN(Number(summary.product_discount))}</b></p>}
        {Number(summary.coupon_discount) > 0 && <p className="flex justify-between text-sm text-green-700"><span>Cupón {summary.coupon_code}</span><b>-{fmtMXN(Number(summary.coupon_discount))}</b></p>}
        <p className="flex justify-between text-sm"><span>Envío {summary.free_shipping ? '(gratis)' : ''}</span><b>{Number(summary.shipping) === 0 ? 'Gratis' : fmtMXN(Number(summary.shipping))}</b></p>
        <p className="flex justify-between text-xl font-black border-t pt-2"><span>Total a pagar</span><span>{fmtMXN(Number(summary.total))}</span></p>
      </>}
    </div>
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
      <label><span className="label">Cupón (opcional)</span><input className="input" value={f.coupon} onChange={set('coupon')} placeholder="LIQUIDA10" /></label>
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
            <span><b>🏪 Depósito en efectivo</b><br /><span className="text-sm text-gray-600">En {CASH_PLACES.join(', ')}, a cuenta {CASH_ACCOUNT_NAME}. Al confirmar el pedido te mostramos el número de cuenta.</span>
              {paymentMethod === 'efectivo' && (
                <span className="block mt-2 bg-white p-2 rounded-lg text-sm">Cuenta {CASH_ACCOUNT_NAME}: <b>{CASH_ACCOUNT}</b> <CopyText text={CASH_ACCOUNT} /><br />En: {CASH_PLACES.join(' · ')}</span>
              )}
            </span>
          </label>
        </div>
      </div>
      {msg && <p className="bg-red-100 text-red-800 p-3 rounded-xl">{msg}</p>}
      <button disabled={loading} className="btn-primary">{loading ? 'Creando pedido…' : 'Confirmar pedido y ver datos para depósito'}</button>
      <p className="text-xs text-gray-500">Tu pedido queda pendiente hasta que verifiquemos tu pago en el banco. En el admin se marca pagado solo después de verificarlo, nunca solo por crear el pedido.</p>
    </form></main>);
}
