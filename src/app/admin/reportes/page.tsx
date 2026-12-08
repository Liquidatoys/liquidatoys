import { supabaseAdmin } from '@/lib/supabase-server';
import { fmtMXN } from '@/lib/money';
export const dynamic = 'force-dynamic';
export default async function Reportes({ searchParams }: { searchParams: { desde?: string; hasta?: string } }) {
  const db = supabaseAdmin();
  let q = db.from('orders').select('*,order_items(*)').eq('payment_status', 'approved').order('created_at', { ascending: false }).limit(1000);
  if (searchParams.desde) q = q.gte('created_at', searchParams.desde);
  if (searchParams.hasta) q = q.lte('created_at', searchParams.hasta + 'T23:59:59');
  const { data: orders } = await q;
  const paid = orders ?? [];
  const ingresos = paid.reduce((s, o) => s + Number(o.total), 0);
  const descuentos = paid.reduce((s, o) => s + Number(o.coupon_discount) + Number(o.product_discount), 0);
  const envio = paid.reduce((s, o) => s + Number(o.shipping_cost), 0);
  const costo = paid.flatMap(o => o.order_items).reduce((s: number, i: any) => s + Number(i.unit_cost) * Number(i.quantity), 0);
  const ganancia = paid.flatMap(o => o.order_items).reduce((s: number, i: any) => s + (Number(i.unit_price) - Number(i.unit_cost)) * Number(i.quantity), 0);
  const unidades = paid.flatMap(o => o.order_items).reduce((s: number, i: any) => s + Number(i.quantity), 0);
  const byProduct = new Map<string, { qty: number; rev: number; profit: number }>();
  paid.flatMap(o => o.order_items).forEach((i: any) => { const e = byProduct.get(i.product_name) ?? { qty: 0, rev: 0, profit: 0 }; e.qty += Number(i.quantity); e.rev += Number(i.line_total); e.profit += (Number(i.unit_price) - Number(i.unit_cost)) * Number(i.quantity); byProduct.set(i.product_name, e); });
  const csvRows = [['folio', 'fecha', 'cliente', 'total', 'costo', 'ganancia'].join(',')].concat(paid.map(o => { const c = o.order_items.reduce((s: number, i: any) => s + Number(i.unit_cost) * Number(i.quantity), 0); return [o.folio, o.created_at, `"${o.customer_name}"`, o.total, c.toFixed(2), (Number(o.total) - Number(o.shipping_cost) - c).toFixed(2)].join(','); }));
  return (<div><h2 className="font-black text-xl">Reportes y rentabilidad</h2>
    <p className="text-sm text-gray-600">Ganancia = precio de venta snapshot − costo snapshot. Ingresos ≠ ganancias. Solo pedidos pagados.</p>
    <form className="flex gap-2 mt-3"><input type="date" name="desde" defaultValue={searchParams.desde} className="input w-44" /><input type="date" name="hasta" defaultValue={searchParams.hasta} className="input w-44" /><button className="btn-orange">Filtrar</button></form>
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
      {[['Ingresos', fmtMXN(ingresos)], ['Costo de mercancía', fmtMXN(costo)], ['Ganancia bruta estimada', fmtMXN(ganancia)], ['Descuentos', fmtMXN(descuentos)], ['Costos de envío cobrados', fmtMXN(envio)], ['Unidades vendidas', String(unidades)], ['Pedidos pagados', String(paid.length)], ['Ticket promedio', paid.length ? fmtMXN(ingresos / paid.length) : fmtMXN(0)]].map(([t, v]) => <div key={t} className="card p-4"><p className="text-xs text-gray-500">{t}</p><p className="text-xl font-black">{v}</p></div>)}
    </div>
    <div className="card p-4 mt-4"><h3 className="font-bold">Ventas por producto</h3>{[...byProduct.entries()].sort((a, b) => b[1].rev - a[1].rev).map(([n, v]) => <p key={n} className="text-sm flex justify-between py-1 border-b"><span>{n} · {v.qty} uds.</span><span>Ingresos {fmtMXN(v.rev)} · Ganancia {fmtMXN(v.profit)}</span></p>)}</div>
    <a href={`/api/admin/reports?desde=${searchParams.desde ?? ''}&hasta=${searchParams.hasta ?? ''}`} className="btn-primary inline-block mt-4 w-auto px-6">Exportar CSV</a>
    <details className="mt-4 text-xs"><summary>Vista previa CSV</summary><pre className="bg-white p-3 overflow-auto">{csvRows.slice(0, 6).join('\n')}</pre></details>
  </div>);
}
