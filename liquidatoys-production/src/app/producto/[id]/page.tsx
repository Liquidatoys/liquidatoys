import { notFound } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { fmtMXN, discountPct } from '@/lib/money';
import ProductCard from '@/components/ProductCard';
import AddToCart from './AddToCart';
export default async function Producto({ params }: { params: { id: string } }) {
  const { data: p } = await supabase.from('products').select('*,product_images(image_url),product_variants(*),categories(name)').eq('slug', params.id).eq('is_active', true).single();
  if (!p) notFound();
  const off = discountPct(Number(p.price), p.compare_at_price ? Number(p.compare_at_price) : null);
  const { data: rel } = await supabase.from('products').select('id,name,slug,price,compare_at_price,stock,is_demo,product_images(image_url)').eq('is_active', true).eq('category_id', p.category_id).neq('id', p.id).gt('stock', 0).limit(4);
  return (<main className="max-w-7xl mx-auto px-4 py-6">
    <div className="grid md:grid-cols-2 gap-8">
      <div><img src={p.product_images?.[0]?.image_url ?? 'https://placehold.co/800x800/D92332/FFFFFF?text=liquidatoys'} alt={p.name} className="w-full rounded-2xl bg-white" />
        <div className="flex gap-2 mt-2">{(p.product_images ?? []).slice(1).map((im: any, i: number) => <img key={i} src={im.image_url} alt="" className="w-20 h-20 rounded-xl object-cover bg-white" />)}</div></div>
      <div>
        {p.is_demo && <span className="bg-black text-white text-xs px-2 py-1 rounded-full">Producto DEMO</span>}
        <h1 className="text-3xl font-black mt-2">{p.name}</h1>
        <p className="text-gray-500">{p.categories?.name}</p>
        {off > 0 && <p className="mt-3"><span className="badge-off">-{off}% de descuento</span> <span className="line-through text-gray-400 ml-2">{fmtMXN(Number(p.compare_at_price))}</span></p>}
        <p className="text-4xl font-black text-[#D92332] mt-2">{fmtMXN(Number(p.price))}</p>
        <p className="mt-2 text-sm">{p.stock > 0 ? `✅ Disponible: ${p.stock} unidades` : '❌ Agotado'}</p>
        <p className="mt-4 text-gray-700">{p.description}</p>
        <AddToCart productId={p.id} stock={p.stock} variants={p.product_variants ?? []} />
        <p className="text-xs text-gray-500 mt-4">Envíos a todo México · Pago seguro con Mercado Pago · Compra como invitado.</p>
      </div>
    </div>
    <h2 className="text-xl font-black mt-12 mb-3">Productos relacionados</h2>
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">{(rel ?? []).map(r => <ProductCard key={r.id} p={r as any} />)}</div>
  </main>);
}
