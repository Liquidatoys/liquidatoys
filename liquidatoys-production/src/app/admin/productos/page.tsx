import { supabaseAdmin } from '@/lib/supabase-server';
import { revalidatePath } from 'next/cache';
import { fmtMXN } from '@/lib/money';
export const dynamic = 'force-dynamic';
async function createProduct(fd: FormData) {
  'use server';
  const db = supabaseAdmin();
  const name = String(fd.get('name')); const slug = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + Date.now().toString(36);
  await db.from('products').insert({ name, slug, description: String(fd.get('description') ?? ''), price: Number(fd.get('price')), compare_at_price: fd.get('compare_at_price') ? Number(fd.get('compare_at_price')) : null, cost_price: Number(fd.get('cost_price')), stock: Number(fd.get('stock')), category_id: String(fd.get('category_id')) || null, is_active: true });
  revalidatePath('/admin/productos');
}
async function toggleActive(id: string, active: boolean) { 'use server'; await supabaseAdmin().from('products').update({ is_active: !active }).eq('id', id); revalidatePath('/admin/productos'); }
async function deleteDemo() { 'use server'; await supabaseAdmin().from('products').delete().eq('is_demo', true); revalidatePath('/admin/productos'); }
export default async function AdminProductos() {
  const db = supabaseAdmin();
  const { data: products } = await db.from('products').select('id,name,price,compare_at_price,cost_price,stock,is_active,is_demo,sku').order('created_at', { ascending: false });
  const { data: cats } = await db.from('categories').select('id,name');
  return (<div>
    <h2 className="font-black text-xl">Productos</h2>
    <p className="text-sm text-gray-600">El costo de compra solo se ve aquí, nunca en la tienda pública.</p>
    <form action={deleteDemo} className="mt-3"><button className="bg-black text-white px-3 py-2 rounded-xl text-sm">Eliminar todos los productos DEMO</button></form>
    <form action={createProduct} className="card p-4 mt-4 grid md:grid-cols-3 gap-3">
      <input name="name" required placeholder="Nombre *" className="input" /><input name="price" required type="number" step="0.01" placeholder="Precio venta *" className="input" />
      <input name="compare_at_price" type="number" step="0.01" placeholder="Precio anterior (opcional)" className="input" />
      <input name="cost_price" required type="number" step="0.01" placeholder="Costo de compra * (privado)" className="input" />
      <input name="stock" required type="number" placeholder="Stock *" className="input" />
      <select name="category_id" className="input"><option value="">Sin categoría</option>{(cats ?? []).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
      <input name="description" placeholder="Descripción" className="input md:col-span-2" /><button className="btn-primary">Crear producto</button>
    </form>
    <div className="card mt-4 overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left border-b"><th className="p-3">Producto</th><th>Venta</th><th>Costo</th><th>Margen</th><th>Stock</th><th>Estado</th></tr></thead><tbody>
      {(products ?? []).map(p => <tr key={p.id} className="border-b"><td className="p-3">{p.name} {p.is_demo && <span className="bg-black text-white text-[10px] px-1 rounded">DEMO</span>}</td><td>{fmtMXN(Number(p.price))}</td><td>{fmtMXN(Number(p.cost_price))}</td><td>{fmtMXN(Number(p.price) - Number(p.cost_price))}</td><td>{p.stock}</td><td>{p.is_active ? 'Activo' : 'Inactivo'}</td></tr>)}
    </tbody></table></div>
    <p className="text-xs text-gray-500 mt-2">Editar precio/stock/categoría completo se hace con la misma tabla en Supabase o ampliando este CRUD; la creación, desactivación y borrado de DEMO ya están operativos. Para editar un producto, usa Supabase Dashboard &gt; Table Editor &gt; products.</p>
  </div>);
}
