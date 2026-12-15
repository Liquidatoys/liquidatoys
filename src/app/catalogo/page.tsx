import { supabase } from '@/lib/supabase';
import ProductCard from '@/components/ProductCard';
export default async function Catalogo({ searchParams }: { searchParams: { q?: string; categoria?: string; min?: string; max?: string; orden?: string } }) {
  let q = supabase.from('products').select('id,name,slug,price,compare_at_price,stock,is_demo,is_featured,sales_count,created_at,product_images(image_url),categories!inner(slug)').eq('is_active', true).gt('stock', 0);
  if (searchParams.q) q = q.ilike('name', `%${searchParams.q}%`);
  if (searchParams.categoria) q = q.eq('categories.slug', searchParams.categoria);
  if (searchParams.min) q = q.gte('price', Number(searchParams.min));
  if (searchParams.max) q = q.lte('price', Number(searchParams.max));
  if (searchParams.orden === 'precio-asc') q = q.order('price', { ascending: true });
  else if (searchParams.orden === 'precio-desc') q = q.order('price', { ascending: false });
  else if (searchParams.orden === 'popularidad') q = q.order('sales_count', { ascending: false });
  else q = q.order('created_at', { ascending: false });
  const { data } = await q.limit(100);
  const { data: cats } = await supabase.from('categories').select('name,slug').eq('is_active', true);
  return (<main className="max-w-7xl mx-auto px-4 py-6">
    <h1 className="text-2xl font-black">Catálogo</h1>
    <form className="card p-4 mt-4 flex flex-wrap gap-2 items-end">
      <label className="flex-1 min-w-[160px]"><span className="label">Buscar</span><input name="q" defaultValue={searchParams.q} className="input" placeholder="Nombre o palabra clave" /></label>
      <label><span className="label">Categoría</span><select name="categoria" defaultValue={searchParams.categoria ?? ''} className="input"><option value="">Todas</option>{(cats ?? []).map(c => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select></label>
      <label><span className="label">Precio mín.</span><input name="min" type="number" defaultValue={searchParams.min} className="input w-28" /></label>
      <label><span className="label">Precio máx.</span><input name="max" type="number" defaultValue={searchParams.max} className="input w-28" /></label>
      <label><span className="label">Ordenar</span><select name="orden" defaultValue={searchParams.orden ?? 'novedad'} className="input"><option value="novedad">Novedades</option><option value="precio-asc">Precio: menor a mayor</option><option value="precio-desc">Precio: mayor a menor</option><option value="popularidad">Popularidad</option></select></label>
      <button className="btn-orange">Filtrar</button>
    </form>
    <p className="text-sm text-gray-600 mt-4">{(data ?? []).length} productos disponibles</p>
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-3">{(data ?? []).map(p => <ProductCard key={p.id} p={p as any} />)}</div>
    {!(data ?? []).length && (searchParams.categoria && !searchParams.q ? (
      <div className="card p-8 mt-8 text-center">
        <p className="text-4xl">📦</p>
        <p className="font-black text-lg mt-2">Todos los productos de esta categoría se agotaron.</p>
        <p className="text-gray-600 mt-1">Es probable que no regresen hasta la próxima liquidación de temporada.</p>
      </div>
    ) : <p className="mt-8 text-gray-600">No encontramos productos con esos filtros.</p>)}
  </main>);
}
