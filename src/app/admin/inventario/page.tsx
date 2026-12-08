import { supabaseAdmin } from '@/lib/supabase-server';
import { revalidatePath } from 'next/cache';
export const dynamic = 'force-dynamic';
async function move(fd: FormData) {
  'use server'; const db = supabaseAdmin();
  const product_id = String(fd.get('product_id')); const type = String(fd.get('type')); const qty = Number(fd.get('quantity')); const reason = String(fd.get('reason') || 'Ajuste manual');
  const { data: p } = await db.from('products').select('stock').eq('id', product_id).single(); if (!p) return;
  const delta = type === 'in' ? qty : type === 'out' ? -qty : qty; // adjustment: qty con signo
  await db.from('products').update({ stock: Math.max(0, p.stock + delta) }).eq('id', product_id);
  await db.from('inventory_movements').insert({ product_id, type: type === 'adjustment' ? 'adjustment' : type, quantity: delta, reason });
  revalidatePath('/admin/inventario');
}
export default async function Inventario() {
  const db = supabaseAdmin();
  const { data: products } = await db.from('products').select('id,name,stock,low_stock_threshold').order('name');
  const { data: moves } = await db.from('inventory_movements').select('*,products(name)').order('created_at', { ascending: false }).limit(100);
  return (<div><h2 className="font-black text-xl">Inventario</h2>
    <form action={move} className="card p-4 mt-4 flex flex-wrap gap-2">
      <select name="product_id" className="input flex-1 min-w-[200px]">{(products ?? []).map(p => <option key={p.id} value={p.id}>{p.name} (stock {p.stock})</option>)}</select>
      <select name="type" className="input"><option value="in">Entrada</option><option value="out">Salida</option><option value="adjustment">Ajuste (+/-)</option></select>
      <input name="quantity" type="number" required placeholder="Cantidad" className="input w-28" />
      <input name="reason" placeholder="Motivo *" required className="input flex-1" /><button className="btn-orange">Registrar movimiento</button>
    </form>
    <div className="card p-4 mt-4"><h3 className="font-bold">Historial (fecha, producto, cantidad, tipo, motivo)</h3>
      {(moves ?? []).map((m: any) => <p key={m.id} className="text-sm py-1 border-b flex justify-between"><span>{new Date(m.created_at).toLocaleString('es-MX')} · {m.products?.name} · {m.type} · {m.quantity} · {m.reason}</span></p>)}
      {!(moves ?? []).length && <p className="text-sm text-gray-500">Sin movimientos aún. Las ventas descuentan stock automáticamente.</p>}
    </div></div>);
}
