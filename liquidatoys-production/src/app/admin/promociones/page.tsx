import { supabaseAdmin } from '@/lib/supabase-server';
import { revalidatePath } from 'next/cache';
export const dynamic = 'force-dynamic';
async function createCoupon(fd: FormData) { 'use server'; const db = supabaseAdmin(); await db.from('coupons').insert({ code: String(fd.get('code')).toUpperCase().trim(), discount_type: String(fd.get('discount_type')), discount_value: Number(fd.get('discount_value')), min_purchase: Number(fd.get('min_purchase') || 0), valid_until: String(fd.get('valid_until') || '') || null }); revalidatePath('/admin/promociones'); }
async function createPromo(fd: FormData) { 'use server'; const db = supabaseAdmin(); await db.from('promotions').insert({ name: String(fd.get('name')), discount_type: String(fd.get('discount_type')), discount_value: Number(fd.get('discount_value')), valid_until: String(fd.get('valid_until') || '') || null }); revalidatePath('/admin/promociones'); }
export default async function Promos() {
  const db = supabaseAdmin();
  const { data: coupons } = await db.from('coupons').select('*').order('created_at', { ascending: false });
  const { data: promos } = await db.from('promotions').select('*').order('created_at', { ascending: false });
  return (<div><h2 className="font-black text-xl">Promociones y cupones</h2><p className="text-sm text-gray-600">Los descuentos se validan en el servidor (src/lib/cart-totals.ts). Las ofertas por producto se hacen con compare_at_price en Productos.</p>
    <form action={createCoupon} className="card p-4 mt-4 flex flex-wrap gap-2"><input name="code" required placeholder="Código *" className="input w-40" /><select name="discount_type" className="input w-36"><option value="percent">% Porcentaje</option><option value="fixed">Monto fijo</option></select><input name="discount_value" required type="number" step="0.01" placeholder="Valor *" className="input w-28" /><input name="min_purchase" type="number" placeholder="Compra mínima" className="input w-36" /><input name="valid_until" type="date" className="input" /><button className="btn-orange">Crear cupón</button></form>
    <form action={createPromo} className="card p-4 mt-3 flex flex-wrap gap-2"><input name="name" required placeholder="Nombre promo *" className="input flex-1" /><select name="discount_type" className="input w-40"><option value="percent">% Porcentaje</option><option value="fixed">Monto fijo</option><option value="special_price">Precio especial</option></select><input name="discount_value" required type="number" step="0.01" placeholder="Valor *" className="input w-28" /><input name="valid_until" type="date" className="input" /><button className="btn-orange">Crear promoción</button></form>
    <div className="grid md:grid-cols-2 gap-4 mt-4">
      <div className="card p-4"><h3 className="font-bold">Cupones</h3>{(coupons ?? []).map((c: any) => <p key={c.id} className="text-sm py-1 border-b">{c.code} · {c.discount_type} {c.discount_value} · mín. ${c.min_purchase} · {c.is_active ? 'activo' : 'inactivo'} · vence {c.valid_until ?? '—'}</p>)}</div>
      <div className="card p-4"><h3 className="font-bold">Promociones</h3>{(promos ?? []).map((p: any) => <p key={p.id} className="text-sm py-1 border-b">{p.name} · {p.discount_type} {p.discount_value} · vence {p.valid_until ?? '—'}</p>)}</div>
    </div></div>);
}
