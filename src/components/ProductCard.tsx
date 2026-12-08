import Link from 'next/link';
import { fmtMXN, discountPct } from '@/lib/money';
export type PublicProduct = { id: string; name: string; slug: string; price: number; compare_at_price: number | null; stock: number; is_demo: boolean; product_images?: { image_url: string }[] };
export default function ProductCard({ p }: { p: PublicProduct }) {
  const img = p.product_images?.[0]?.image_url ?? `https://placehold.co/800x800/D92332/FFFFFF?text=${encodeURIComponent(p.name.slice(0, 20))}`;
  const off = discountPct(Number(p.price), p.compare_at_price ? Number(p.compare_at_price) : null);
  return (<Link href={`/producto/${p.slug}`} className="card hover:shadow-lg transition block">
    <div className="relative"><img src={img} alt={p.name} className="w-full aspect-square object-cover" />
      {off > 0 && <span className="badge-off absolute top-2 left-2">-{off}%</span>}
      {p.is_demo && <span className="absolute top-2 right-2 bg-black/70 text-white text-[10px] px-2 py-1 rounded-full">DEMO</span>}</div>
    <div className="p-3"><h3 className="font-semibold line-clamp-2 min-h-[2.5rem]">{p.name}</h3>
      {p.compare_at_price && <p className="text-gray-400 line-through text-sm">{fmtMXN(Number(p.compare_at_price))}</p>}
      <p className="text-[#D92332] font-black text-xl">{fmtMXN(Number(p.price))}</p>
      <p className="text-xs text-gray-500">{p.stock > 0 ? `Disponible: ${p.stock}` : 'Agotado'}</p></div>
  </Link>);
}
