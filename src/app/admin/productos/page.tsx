import { supabaseAdmin } from '@/lib/supabase-server';
import { revalidatePath } from 'next/cache';
import { fmtMXN } from '@/lib/money';
export const dynamic = 'force-dynamic';

async function createProduct(fd: FormData) {
  'use server';
  const db = supabaseAdmin();
  const name = String(fd.get('name'));
  const slug =
    name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') +
    '-' +
    Date.now().toString(36);

  // Fotos: hasta 3 por producto. Se pueden subir archivos o pegar una URL.
  // Si no hay foto, la tienda muestra la imagen genérica de liquidatoys.
  const imageUrls: string[] = [];
  const urlFromField = String(fd.get('image_url') ?? '').trim();
  if (urlFromField) imageUrls.push(urlFromField);
  const files = (fd.getAll('images') as File[]).filter((f) => f && f.size > 0).slice(0, 3);
  // Compatibilidad: el campo anterior se llamaba "image".
  const oldFile = fd.get('image') as File | null;
  if (files.length === 0 && oldFile && oldFile.size > 0) files.push(oldFile);
  for (let idx = 0; idx < files.length && imageUrls.length < 3; idx++) {
    const file = files[idx];
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
    const path = `${slug}-${idx + 1}.${ext}`;
    let { error } = await db.storage.from('product-images').upload(path, file, {
      contentType: file.type || 'image/jpeg',
      upsert: true,
    });
    if (error && /not found|bucket/i.test(error.message)) {
      // Crea el bucket público la primera vez que se sube una foto.
      await db.storage.createBucket('product-images', { public: true });
      ({ error } = await db.storage.from('product-images').upload(path, file, {
        contentType: file.type || 'image/jpeg',
        upsert: true,
      }));
    }
    if (!error) {
      const { data } = db.storage.from('product-images').getPublicUrl(path);
      imageUrls.push(data.publicUrl);
    }
  }

  const { data: created } = await db
    .from('products')
    .insert({
      name,
      slug,
      description: String(fd.get('description') ?? ''),
      price: Number(fd.get('price')),
      compare_at_price: fd.get('compare_at_price') ? Number(fd.get('compare_at_price')) : null,
      cost_price: Number(fd.get('cost_price')),
      stock: Number(fd.get('stock')),
      category_id: String(fd.get('category_id')) || null,
      is_active: true,
    })
    .select('id')
    .single();

  if (created && imageUrls.length > 0) {
    await db.from('product_images').insert(
      imageUrls.slice(0, 3).map((image_url, sort_order) => ({
        product_id: created.id,
        image_url,
        sort_order,
      })),
    );
  }
  revalidatePath('/admin/productos'); revalidatePath('/'); revalidatePath('/catalogo');
}
async function toggleProduct(fd: FormData) {
  'use server';
  const id = String(fd.get('id'));
  const active = String(fd.get('active')) === 'true';
  await supabaseAdmin().from('products').update({ is_active: !active }).eq('id', id);
  revalidatePath('/admin/productos'); revalidatePath('/'); revalidatePath('/catalogo');
}
async function deleteProduct(fd: FormData) {
  'use server';
  const id = String(fd.get('id'));
  // Las fotos y variantes se borran en cascada; los pedidos ya hechos
  // conservan el nombre y precio guardados al momento de la venta.
  await supabaseAdmin().from('products').delete().eq('id', id);
  revalidatePath('/admin/productos'); revalidatePath('/'); revalidatePath('/catalogo');
}
async function deleteDemo() { 'use server'; await supabaseAdmin().from('products').delete().eq('is_demo', true); revalidatePath('/admin/productos'); revalidatePath('/'); revalidatePath('/catalogo'); }
export default async function AdminProductos() {
  const db = supabaseAdmin();
  const { data: products } = await db.from('products').select('id,name,price,compare_at_price,cost_price,stock,is_active,is_demo,sku').order('created_at', { ascending: false });
  const { data: cats } = await db.from('categories').select('id,name');
  return (<div>
    <h2 className="font-black text-xl">Productos</h2>
    <p className="text-sm text-gray-600">El costo de compra solo se ve aquí, nunca en la tienda pública.</p>
    <form action={deleteDemo} className="mt-3"><button className="bg-black text-white px-3 py-2 rounded-xl text-sm">Eliminar todos los productos DEMO</button></form>
    <form action={createProduct} encType="multipart/form-data" className="card p-4 mt-4 grid md:grid-cols-3 gap-3">
      <input name="name" required placeholder="Nombre *" className="input" /><input name="price" required type="number" step="0.01" placeholder="Precio venta *" className="input" />
      <input name="compare_at_price" type="number" step="0.01" placeholder="Precio anterior (opcional)" className="input" />
      <input name="cost_price" required type="number" step="0.01" placeholder="Costo de compra * (privado)" className="input" />
      <input name="stock" required type="number" placeholder="Stock *" className="input" />
      <select name="category_id" className="input"><option value="">Sin categoría</option>{(cats ?? []).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
      <input name="description" placeholder="Descripción" className="input md:col-span-2" />
      <label className="input md:col-span-2 flex items-center gap-2 text-sm text-gray-600">
        Fotos del producto (hasta 3):
        <input name="images" type="file" accept="image/*" multiple className="flex-1" />
      </label>
      <input name="image_url" type="url" placeholder="O pega la URL de una foto (opcional)" className="input md:col-span-2" />
      <button className="btn-primary">Crear producto</button>
    </form>
    <p className="text-xs text-gray-500 mt-2">Hasta 3 fotos por producto: se suben a Supabase Storage (bucket público product-images, se crea solo la primera vez) o se guarda la URL que pegues. En la ficha del producto el comprador puede deslizar, usar las flechas ‹ › o tocar las miniaturas para ver la siguiente o la anterior. Sin foto, el producto usa la imagen genérica de liquidatoys.</p>
    <div className="card mt-4 overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left border-b"><th className="p-3">Producto</th><th>Venta</th><th>Costo</th><th>Margen</th><th>Stock</th><th>Estado</th><th>Acción</th></tr></thead><tbody>
      {(products ?? []).map(p => <tr key={p.id} className="border-b"><td className="p-3">{p.name} {p.is_demo && <span className="bg-black text-white text-[10px] px-1 rounded">DEMO</span>}</td><td>{fmtMXN(Number(p.price))}</td><td>{fmtMXN(Number(p.cost_price))}</td><td>{fmtMXN(Number(p.price) - Number(p.cost_price))}</td><td>{p.stock}</td><td>{p.is_active ? 'Activo' : 'Inactivo'}</td>
      <td className="p-3"><div className="flex gap-2">
        <a href={`/admin/productos/${p.id}`} className="bg-[#FFC928] text-[#252A35] px-2 py-1 rounded-lg text-xs font-bold inline-block">Editar</a>
        <form action={toggleProduct}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="active" value={String(p.is_active)} /><button className="bg-gray-200 px-2 py-1 rounded-lg text-xs">{p.is_active ? 'Desactivar' : 'Activar'}</button></form>
        <form action={deleteProduct}><input type="hidden" name="id" value={p.id} /><button className="bg-[#D92332] text-white px-2 py-1 rounded-lg text-xs">Eliminar</button></form>
      </div></td></tr>)}
    </tbody></table></div>
    <p className="text-xs text-gray-500 mt-2">Eliminar borra el producto de la tienda y sus fotos. Si ese producto ya se vendió, el pedido guarda el nombre y el precio de cuando se vendió, así que el historial no se pierde.</p>
    <p className="text-xs text-gray-500 mt-2">Para editar un producto usa el botón Editar de su fila: ahí cambias título, precio, precio anterior, costo, stock, categoría, descripción y fotos (conservar, quitar o agregar, hasta 3 en total). El enlace del producto no cambia al editar el título.</p>
  </div>);
}
