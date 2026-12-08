import { supabaseAdmin } from '@/lib/supabase-server';
import { revalidatePath } from 'next/cache';
import { fmtMXN } from '@/lib/money';
export const dynamic = 'force-dynamic';
async function updateOrder(fd: FormData) {
  'use server'; const db = supabaseAdmin(); const id = String(fd.get('order_id'));
  const status = String(fd.get('status')); const carrier = String(fd.get('carrier') || ''); const tracking = String(fd.get('tracking') || '');
  await db.from('orders').update({ status }).eq('id', id);
  if (carrier || tracking) {
    const { data: s } = await db.from('shipments').select('id').eq('order_id', id).single();
    if (s) await db.from('shipments').update({ carrier: carrier || null, tracking_number: tracking || null, status: status === 'shipped' ? 'shipped' : status === 'delivered' ? 'delivered' : 'pending' }).eq('id', s.id);
    else await db.from('shipments').insert({ order_id: id, carrier: carrier || null, tracking_number: tracking || null, status: status === 'shipped' ? 'shipped' : 'pending' });
  }
  revalidatePath('/admin/pedidos');
}
async function markPaid(fd: FormData) {
  'use server'; const db = supabaseAdmin(); const id = String(fd.get('order_id'));
  // SOLO tras verificar el pago en Mercado Pago (panel de MP o webhook). No usar por volver a la página de éxito.
  await db.from('orders').update({ payment_status: 'approved', status: 'paid' }).eq('id', id);
  revalidatePath('/admin/pedidos');
}
const STATUSES = ['pending_payment', 'paid', 'preparing', 'shipped', 'delivered', 'cancelled'];
export default async function Pedidos({ searchParams }: { searchParams: { estado?: string } }) {
  const db = supabaseAdmin();
  let q = db.from('orders').select('*,order_items(*),shipments(*)').order('created_at', { ascending: false }).limit(100);
  if (searchParams.estado) q = q.eq('status', searchParams.estado);
  const { data: orders } = await q;
  return (<div><h2 className="font-black text-xl">Pedidos</h2>
    <div className="flex flex-wrap gap-2 mt-3">{['', ...STATUSES].map(s => <a key={s || 'todos'} href={s ? `/admin/pedidos?estado=${s}` : '/admin/pedidos'} className="bg-white border px-3 py-1 rounded-full text-sm">{s || 'Todos'}</a>)}</div>
    {(orders ?? []).map((o: any) => <div key={o.id} className="card p-4 mt-3">
      <p className="font-bold">{o.folio} · {o.customer_name} · {o.customer_email} · {new Date(o.created_at).toLocaleString('es-MX')}</p>
      <p className="text-sm">Dirección: {o.shipping_street} {o.shipping_exterior}, {o.shipping_neighborhood}, {o.shipping_city}, {o.shipping_state} CP {o.shipping_postal_code} {o.delivery_notes ? `· Ref: ${o.delivery_notes}` : ''}</p>
      <p className="text-sm">{o.order_items.map((i: any) => `${i.quantity}× ${i.product_name} (${fmtMXN(Number(i.unit_price))})`).join(' · ')}</p>
      <p className="text-sm">Subtotal {fmtMXN(Number(o.subtotal))} · Descuento {fmtMXN(Number(o.coupon_discount) + Number(o.product_discount))} · Envío {fmtMXN(Number(o.shipping_cost))} · <b>Total {fmtMXN(Number(o.total))}</b> · Pago: {o.payment_status} ({o.payment_method})</p>
      <p className="text-sm">Guía actual: {o.shipments?.[0]?.carrier ?? '—'} / {o.shipments?.[0]?.tracking_number ?? 'sin guía'}</p>
      <form action={updateOrder} className="flex flex-wrap gap-2 mt-2">
        <input type="hidden" name="order_id" value={o.id} />
        <select name="status" defaultValue={o.status} className="input w-44">{STATUSES.map(s => <option key={s} value={s}>{s}</option>)}</select>
        <input name="carrier" placeholder="Paquetería (Estafeta/DHL/FedEx)" defaultValue={o.shipments?.[0]?.carrier ?? ''} className="input w-52" />
        <input name="tracking" placeholder="Número de guía" defaultValue={o.shipments?.[0]?.tracking_number ?? ''} className="input w-44" />
        <button className="btn-orange">Actualizar pedido / envío</button>
      </form>
      {o.payment_status !== 'approved' && <form action={markPaid} className="mt-2"><input type="hidden" name="order_id" value={o.id} /><button className="text-sm underline">Marcar pagado (solo tras verificar en Mercado Pago)</button></form>}
    </div>)}
    {!(orders ?? []).length && <p className="text-gray-500 mt-4">No hay pedidos en este filtro.</p>}
  </div>);
}
