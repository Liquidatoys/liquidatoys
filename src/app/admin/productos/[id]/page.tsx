import { supabaseAdmin } from '@/lib/supabase-server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import Link from 'next/link';
export const dynamic = 'force-dynamic';

async function updateProduct(fd: FormData) {
  'use server';
  const db = supabaseAdmin();
  const id = String(fd.get('id'));
  const name = String(fd.get('name')).trim();

  // Fotos actuales: se conservan solo las marcadas; las demás se borran.
  const keep = fd.getAll('keep_image').map(String);
  const { data: existing } = await db.from('product_images').select('id').eq('product_id', id);
  const toDelete = (existing ?? []).map((im: any) => im.id).filter((imId: string) => !keep.includes(imId));
  if (toDelete.length > 0) await db.from('product_images').delete().in('id', toDelete);
  const keptCount = keep.length;

  // Fotos nuevas (archivos o URL), hasta completar 3 en total.
  const imageUrls: string[] = [];
  const urlFromField = String(fd.get('image_url') ?? '').trim();
  if (urlFromField) imageUrls.push(urlFromField);
  const files = (fd.getAll('images') as File[]).filter((f) => f && f.size > 0);
  for (let idx = 0; idx < files.length && imageUrls.length + keptCount < 3; idx++) {
    const file = files[idx];
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
    const path = `${id}-${Date.now().toString(36)}-${idx + 1}.${ext}`;
    let { error } = await db.storage.from('product-images').upload(path, file, {
      contentType: file.type || 'image/jpeg',
      upsert: true,
    });
    if (error && /not found|bucket/i.test(error.message)) {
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
  if (imageUrls.length > 0) {
    await db.from('product_images').insert(
      imageUrls.map((image_url, i) => ({ product_id: id, image_url, sort_order: keptCount + i })),
    );
  }

  // El slug no cambia al editar el título, para no romper los enlaces del producto.
  await db.from('products').update({
    name,
    description: String(fd.get('description') ?? ''),
    price: Number(fd.get('price')),
    compare_at_price: fd.get('compare_at_price') ? Number(fd.get('compare_at_price')) : null,
    cost_price: Number(fd.get('cost_price')),
    stock: Number(fd.get('stock')),
    category_id: String(fd.get('category_id')) || null,
  }).eq('id', id);

  revalidatePath('/admin/productos'); revalidatePath('/'); revalidatePath('/catalogo');
  redirect('/admin/productos');
}

export default async function EditarProducto({ params }: { params: { id: string } }) {
  const db = supabaseAdmin();
  const { data: p } = await db.from('products').select('*').eq('id', params.id).single();
  if (!p) return (<div><h2 className="font-black text-xl">Producto no encontrado</h2><Link href="/admin/productos" className="text-[#D92332] font-bold">← Volver a productos</Link></div>);
  const { data: images } = await db.from('product_images').select('id,image_url,sort_order').eq('product_id', p.id).order('sort_order');
  const { data: cats } = await db.from('categories').select('id,name');
  return (<div>
    <h2 className="font-black text-xl">Editar producto</h2>
    <p className="text-sm text-gray-600">Cambia el título, precio, descripción, stock, categoría y fotos. El costo de compra solo se ve aquí, nunca en la tienda pública.</p>
    <form action={updateProduct} encType="multipart/form-data" className="card p-4 mt-4 grid md:grid-cols-3 gap-3">
      <input type="hidden" name="id" value={p.id} />
      <label className="md:col-span-3"><span className="label">Título *</span><input name="name" required defaultValue={p.name} className="input w-full" /></label>
      <label><span className="label">Precio venta *</span><input name="price" required type="number" step="0.01" defaultValue={p.price} className="input w-full" /></label>
      <label><span className="label">Precio anterior (opcional)</span><input name="compare_at_price" type="number" step="0.01" defaultValue={p.compare_at_price ?? ''} className="input w-full" /></label>
      <label><span className="label">Costo de compra * (privado)</span><input name="cost_price" required type="number" step="0.01" defaultValue={p.cost_price} className="input w-full" /></label>
      <label><span className="label">Stock *</span><input name="stock" required type="number" defaultValue={p.stock} className="input w-full" /></label>
      <label><span className="label">Categoría</span><select name="category_id" defaultValue={p.category_id ?? ''} className="input w-full"><option value="">Sin categoría</option>{(cats ?? []).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      <label className="md:col-span-3"><span className="label">Descripción</span><textarea name="description" defaultValue={p.description ?? ''} rows={3} className="input w-full" /></label>
      <div className="md:col-span-3">
        <p className="label">Fotos actuales (máx. 3 en total)</p>
        {(images ?? []).length === 0 && <p className="text-sm text-gray-500">Este producto no tiene fotos.</p>}
        <div className="flex gap-3 flex-wrap">
          {(images ?? []).map(im => (
            <label key={im.id} className="block text-center">
              <img src={im.image_url} alt="" className="w-24 h-24 object-cover rounded-xl border" />
              <span className="text-xs flex items-center gap-1 justify-center mt-1"><input type="checkbox" name="keep_image" value={im.id} defaultChecked /> Conservar</span>
            </label>
          ))}
        </div>
        <p className="text-xs text-gray-500 mt-1">Desmarca las fotos que quieras quitar. Las que quites se borran del producto.</p>
      </div>
      <label className="input md:col-span-2 flex items-center gap-2 text-sm text-gray-600">
        Agregar fotos:
        <input name="images" type="file" accept="image/*" multiple className="flex-1" />
      </label>
      <input name="image_url" type="url" placeholder="O pega la URL de una foto (opcional)" className="input md:col-span-2" />
      <div className="md:col-span-3 flex gap-2">
        <button className="btn-primary">Guardar cambios</button>
        <Link href="/admin/productos" className="bg-gray-200 px-4 py-2 rounded-xl font-bold inline-block">Cancelar</Link>
      </div>
    </form>
    <p className="text-xs text-gray-500 mt-2">Hasta 3 fotos por producto entre las que conserves y las nuevas. En la ficha del producto el comprador puede deslizar, usar las flechas ‹ › o tocar las miniaturas.</p>
  </div>);
}
