import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-server';

// Webhook Mercado Pago — LA ÚNICA vía que marca un pedido como pagado (junto con
// la verificación manual en admin). Nunca confiar en back_urls / página de éxito.
export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const paymentId = body?.data?.id ?? body?.id;
    const topic = body?.type ?? body?.topic;
    if (topic !== 'payment' || !paymentId) return NextResponse.json({ ok: true, ignored: true });
    if (!process.env.MERCADOPAGO_ACCESS_TOKEN) return NextResponse.json({ error: 'Sin MERCADOPAGO_ACCESS_TOKEN' }, { status: 500 });
    // Verificar el pago directamente con la API de Mercado Pago
    const res = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, { headers: { Authorization: `Bearer ${process.env.MERCADOPAGO_ACCESS_TOKEN}` } });
    if (!res.ok) return NextResponse.json({ error: 'No se pudo verificar el pago' }, { status: 502 });
    const mp = await res.json();
    const folio = mp.external_reference as string;
    const statusMap: Record<string, string> = { approved: 'approved', rejected: 'rejected', cancelled: 'cancelled', pending: 'pending', in_process: 'pending' };
    const payStatus = statusMap[mp.status] ?? 'pending';
    const db = supabaseAdmin();
    const { data: order } = await db.from('orders').select('id,total').eq('folio', folio).single();
    if (!order) return NextResponse.json({ ok: true, unknown_folio: folio });
    // Validar monto (tolerancia de $1 por redondeo)
    if (Math.abs(Number(mp.transaction_amount) - Number(order.total)) > 1) {
      await db.from('payments').insert({ order_id: order.id, provider: 'mercadopago', provider_payment_id: String(mp.id), status: 'rejected', amount: Number(mp.transaction_amount), raw_payload: mp });
      return NextResponse.json({ ok: true, amount_mismatch: true });
    }
    await db.from('payments').upsert({ order_id: order.id, provider: 'mercadopago', provider_payment_id: String(mp.id), status: payStatus, amount: Number(mp.transaction_amount), raw_payload: mp }, { onConflict: 'provider_payment_id' });
    if (payStatus === 'approved') await db.from('orders').update({ payment_status: 'approved', status: 'paid' }).eq('id', order.id);
    else await db.from('orders').update({ payment_status: payStatus }).eq('id', order.id);
    return NextResponse.json({ ok: true });
  } catch (e: any) { return NextResponse.json({ error: e.message }, { status: 500 }); }
}
