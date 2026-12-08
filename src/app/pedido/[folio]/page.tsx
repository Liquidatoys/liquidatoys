import { supabaseServer } from '@/lib/supabase-server';
import { fmtMXN } from '@/lib/money';
export default async function Pedido({ params, searchParams }: { params: { folio: string }; searchParams: { email?: string } }) {
  const db = supabaseServer();
  const { data: o } = await db.from('orders').select('*,order_items(*),shipments(*)').eq('folio', params.folio).single();
  if (!o || (searchParams.email && o.customer_email.toLowerCase() !== searchParams.email.toLowerCase())) {
    return (<main className="max-w-xl mx-auto px-4 py-10"><h1 className="text-xl font-black">Pedido no encontrado</h1><p>Verifica el folio y el correo usado en la compra, o usa /rastreo.</p></main>);
  }
  return (<main className="max-w-2xl mx-auto px-4 py-6"><h1 className="text-2xl font-black">Pedido {o.folio}</h1>
    <p className="mt-2">Estado del pedido: <b>{o.status}</b> · Pago: <b>{o.payment_status}</b></p>
    <p className="text-sm text-gray-600">Cliente: {o.customer_name} · {o.shipping_street} {o.shipping_exterior}, {o.shipping_neighborhood}, {o.shipping_city}, {o.shipping_state} CP {o.shipping_postal_code}</p>
    <div className="card p-4 mt-4">{o.order_items.map((i: any) => <p key={i.id} className="flex justify-between py-1"><span>{i.quantity} × {i.product_name}</span><b>{fmtMXN(Number(i.line_total))}</b></p>)}
      <p className="flex justify-between border-t pt-2 font-black"><span>Total</span><span>{fmtMXN(Number(o.total))}</span></p></div>
    {o.shipments?.[0] && <p className="mt-4">Paquetería: {o.shipments[0].carrier ?? '—'} · Guía: {o.shipments[0].tracking_number ?? 'pendiente'} · Estado: {o.shipments[0].status}</p>}
    {o.payment_status === 'pending' && <p className="bg-yellow-100 p-3 rounded-xl mt-4">Tu pago está pendiente de confirmación por Mercado Pago. No se marca pagado solo por volver a esta página.</p>}
  </main>);
}
