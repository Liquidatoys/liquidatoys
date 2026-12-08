'use client';
import { useState } from 'react';
import { getCart, clearCart } from '@/lib/cart';
export default function Checkout() {
  const [f, setF] = useState({ full_name: '', email: '', phone: '', postal_code: '', state: '', city: '', neighborhood: '', street: '', exterior: '', interior: '', notes: '', coupon: '' });
  const [msg, setMsg] = useState(''); const [loading, setLoading] = useState(false);
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setLoading(true); setMsg('');
    const items = getCart(); if (!items.length) { setMsg('Tu carrito está vacío.'); setLoading(false); return; }
    const res = await fetch('/api/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...f, items, coupon: f.coupon || null }) });
    const j = await res.json(); setLoading(false);
    if (!res.ok) { setMsg(j.error ?? 'No se pudo crear el pedido'); return; }
    clearCart();
    if (j.init_point) window.location.href = j.init_point;
    else { setMsg(`Pedido creado: ${j.folio}. Te avisaremos cuando se confirme el pago.`); window.location.href = `/pedido/${j.folio}?email=${encodeURIComponent(f.email)}`; }
  }
  return (<main className="max-w-2xl mx-auto px-4 py-6"><h1 className="text-2xl font-black">Checkout — compra como invitado</h1>
    <p className="text-sm text-gray-600 mt-1">No necesitas crear cuenta. El total se recalcula en el servidor y se verifica el stock antes de confirmar.</p>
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
      {msg && <p className="bg-red-100 text-red-800 p-3 rounded-xl">{msg}</p>}
      <button disabled={loading} className="btn-primary">{loading ? 'Creando pedido…' : 'Confirmar y pagar con Mercado Pago'}</button>
      <p className="text-xs text-gray-500">El pedido se marca PAGADO solo cuando Mercado Pago lo confirma por webhook/API, nunca solo por volver a esta página.</p>
    </form></main>);
}
