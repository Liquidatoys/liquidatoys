import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import ProductCard from '@/components/ProductCard';
export const revalidate = 60;
async function getProducts() {
  const { data } = await supabase.from('products').select('id,name,slug,price,compare_at_price,stock,is_demo,is_featured,sales_count,created_at,product_images(image_url)').eq('is_active', true).gt('stock', 0).order('created_at', { ascending: false }).limit(60);
  return data ?? [];
}
export default async function Home() {
  const all = await getProducts();
  const featured = all.filter(p => p.is_featured).slice(0, 8);
  const offers = all.filter(p => p.compare_at_price && Number(p.compare_at_price) > Number(p.price)).slice(0, 8);
  const best = [...all].sort((a, b) => (b.sales_count ?? 0) - (a.sales_count ?? 0)).slice(0, 8);
  const newest = all.slice(0, 8);
  const { data: cats } = await supabase.from('categories').select('id,name,slug').eq('is_active', true).order('sort_order');
  return (<main className="max-w-7xl mx-auto px-4">
    <section className="bg-gradient-to-r from-[#D92332] to-[#FF791F] text-white rounded-3xl mt-4 p-8 md:p-12">
      <h1 className="text-4xl md:text-5xl font-black">¡Encuentra más, paga menos!</h1>
      <p className="mt-2 text-lg">Liquidaciones reales en tecnología, hogar, herramientas, juguetes y más.</p>
      <p className="mt-1 text-sm bg-black/20 inline-block px-3 py-1 rounded-full">Envío gratis en pedidos desde $999 MXN · Cupón LIQUIDA10</p>
      <div className="mt-5"><Link href="/catalogo" className="bg-[#FFC928] text-[#252A35] font-black px-6 py-3 rounded-xl inline-block">Ver ofertas →</Link></div>
    </section>
    <section className="mt-8"><h2 className="text-xl font-black mb-3">Categorías</h2><div className="flex flex-wrap gap-2">{(cats ?? []).map(c => <Link key={c.id} href={`/catalogo?categoria=${c.slug}`} className="bg-white border px-4 py-2 rounded-full font-semibold">{c.name}</Link>)}</div></section>
    <Section title="🔥 Ofertas y liquidaciones" items={offers} />
    <Section title="⭐ Productos destacados" items={featured} />
    <Section title="🏆 Más vendidos" items={best} />
    <Section title="🆕 Recién agregados" items={newest} />
    <section className="grid md:grid-cols-3 gap-4 mt-10">
      {[['🚚 Envíos a todo México', 'Entrega a domicilio en todo el país. Registra tu guía desde el panel.'], ['🔒 Pago seguro', 'Paga con tarjeta de crédito, débito y métodos de Mercado Pago.'], ['↩️ Compra sin cuenta', 'Compra como invitado y rastrea tu pedido con folio + correo.']].map(([t, d]) => <div key={t} className="card p-5"><p className="font-bold">{t}</p><p className="text-sm text-gray-600 mt-1">{d}</p></div>)}
    </section>
    <p className="text-xs text-gray-500 mt-8">Los productos marcados DEMO son datos de ejemplo para probar la tienda y se pueden eliminar desde el panel antes de operar. No se inventan reseñas ni ventas.</p>
  </main>);
}
function Section({ title, items }: { title: string; items: any[] }) {
  if (!items.length) return null;
  return (<section className="mt-10"><h2 className="text-xl font-black mb-3">{title}</h2><div className="grid grid-cols-2 md:grid-cols-4 gap-4">{items.map(p => <ProductCard key={p.id} p={p} />)}</div></section>);
}
