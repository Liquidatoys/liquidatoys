import { supabaseAdmin } from '@/lib/supabase-server';
import { fmtMXN } from '@/lib/money';
export const dynamic = 'force-dynamic';
export default async function AdminDashboard() {
  const db = supabaseAdmin();
  const { data: orders } = await db.from('orders').select('*,order_items(unit_price,unit_cost,quantity)').order('created_at', { ascending: false }).limit(500);
  const paid = (orders ?? []).filter(o => o.payment_status === 'approved');
  const now = new Date(); const day = (d: Date) => d.toISOString().slice(0, 10);
  const sum = (arr: any[]) => arr.reduce((s, o) => s + Number(o.total), 0);
  const profit = (arr: any[]) => arr.flatMap(o => o.order_items ?? []).reduce((s: number, i: any) => s + (Number(i.unit_price) - Number(i.unit_cost)) * Number(i.quantity), 0);
  const today = paid.filter(o => day(new Date(o.created_at)) === day(now));
  const week = paid.filter(o => new Date(o.created_at) >= new Date(now.getTime() - 7 * 864e5));
  const month = paid.filter(o => new Date(o.created_at).getMonth() === now.getMonth() && new Date(o.created_at).getFullYear() === now.getFullYear());
  const { data: low } = await db.from('products').select('name,stock,low_stock_threshold').lte('stock', 5).eq('is_active', true).order('stock');
  const bestMap = new Map<string, number>(); paid.forEach(o => (o.order_items ?? []).forEach((i: any) => bestMap.set(i.product_name ?? i.product_id, (bestMap.get(i.product_name ?? i.product_id) ?? 0) + Number(i.quantity))));
  const best = [...bestMap.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const kpis: [string, string][] = [
    ['Ventas hoy (pagadas)', fmtMXN(sum(today))], ['Ventas semana', fmtMXN(sum(week))], ['Ventas mes', fmtMXN(sum(month))],
    ['Pedidos (total)', String((orders ?? []).length)], ['Pedidos pendientes', String((orders ?? []).filter(o => o.status === 'pending_payment').length)],
    ['Ticket promedio', paid.length ? fmtMXN(sum(paid) / paid.length) : fmtMXN(0)], ['Ganancia estimada (pagadas)', fmtMXN(profit(paid))],
    ['Pedidos enviados', String((orders ?? []).filter(o => o.status === 'shipped').length)]];
  return (<div>
    <p className="text-sm text-gray-600">Solo se cuentan como ventas las pagadas (payment_status = approved). Los datos DEMO no son ventas reales.</p>
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">{kpis.map(([t, v]) => <div key={t} className="card p-4"><p className="text-xs text-gray-500">{t}</p><p className="text-xl font-black">{v}</p></div>)}</div>
    <div className="grid md:grid-cols-2 gap-4 mt-6">
      <div className="card p-4"><h2 className="font-bold">Más vendidos (pagados)</h2>{best.length ? best.map(([n, q]) => <p key={n} className="flex justify-between py-1"><span>{n}</span><b>{q} uds.</b></p>) : <p className="text-sm text-gray-500">Aún no hay ventas pagadas.</p>}</div>
      <div className="card p-4"><h2 className="font-bold">Stock bajo (≤ 5)</h2>{(low ?? []).map((p: any) => <p key={p.name} className="flex justify-between py-1"><span>{p.name}</span><b className="text-red-600">{p.stock}</b></p>)}</div>
    </div>
    <div className="card p-4 mt-4"><h2 className="font-bold">Últimos pedidos</h2>{(orders ?? []).slice(0, 10).map((o: any) => <p key={o.id} className="flex justify-between py-1 text-sm"><span>{o.folio} · {o.customer_name}</span><span>{o.status} · {fmtMXN(Number(o.total))}</span></p>)}</div>
  </div>);
}
