import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import ProductCard from '@/components/ProductCard';
import CountdownBanner from '@/components/CountdownBanner';
import ShippingBanner from '@/components/ShippingBanner';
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
    <CountdownBanner />
    <ShippingBanner />
    <section className="mt-8"><h2 className="text-xl font-black mb-3">Categorías</h2><div className="flex flex-wrap gap-2">{(cats ?? []).map(c => <Link key={c.id} href={`/catalogo?categoria=${c.slug}`} className="bg-white border px-4 py-2 rounded-full font-semibold">{c.name}</Link>)}</div></section>
    <Section title="🔥 Ofertas y liquidaciones" items={offers} />
    <Section title="⭐ Productos destacados" items={featured} />
    <Section title="🏆 Más vendidos" items={best} />
    <Section title="🆕 Recién agregados" items={newest} />
    <section className="grid md:grid-cols-3 gap-4 mt-10">
      {[['🚚 Envíos a todo México', 'Entrega a domicilio en todo el país.'], ['🔒 Pago seguro', 'Paga en efectivo con QR en tienda.'], ['↩️ Compra sin cuenta', 'Compra como invitado y rastrea tu pedido con folio + correo.']].map(([t, d]) => <div key={t} className="card p-5"><p className="font-bold">{t}</p><p className="text-sm text-gray-600 mt-1">{d}</p></div>)}
    </section>
  </main>);
}
function Section({ title, items }: { title: string; items: any[] }) {
  if (!items.length) return null;
  return (<section className="mt-10"><h2 className="text-xl font-black mb-3">{title}</h2><div className="grid grid-cols-2 md:grid-cols-4 gap-4">{items.map(p => <ProductCard key={p.id} p={p} />)}</div></section>);
}
