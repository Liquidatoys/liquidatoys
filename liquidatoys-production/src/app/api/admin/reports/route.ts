import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-server';
export async function GET(req: Request) {
  const u = new URL(req.url); const desde = u.searchParams.get('desde'); const hasta = u.searchParams.get('hasta');
  const db = supabaseAdmin();
  let q = db.from('orders').select('*,order_items(*)').eq('payment_status', 'approved').order('created_at', { ascending: false });
  if (desde) q = q.gte('created_at', desde); if (hasta) q = q.lte('created_at', hasta + 'T23:59:59');
  const { data } = await q;
  const rows = [['folio', 'fecha', 'cliente', 'email', 'total', 'costo_mercancia', 'ganancia_bruta', 'descuentos', 'envio']];
  (data ?? []).forEach(o => { const c = o.order_items.reduce((s: number, i: any) => s + Number(i.unit_cost) * Number(i.quantity), 0); const g = o.order_items.reduce((s: number, i: any) => s + (Number(i.unit_price) - Number(i.unit_cost)) * Number(i.quantity), 0); rows.push([o.folio, o.created_at, `"${o.customer_name}"`, o.customer_email, o.total, c.toFixed(2), g.toFixed(2), (Number(o.coupon_discount) + Number(o.product_discount)).toFixed(2), o.shipping_cost]); });
  const csv = rows.map(r => r.join(',')).join('\n');
  return new NextResponse(csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="liquidatoys-reportes.csv"' } });
}
