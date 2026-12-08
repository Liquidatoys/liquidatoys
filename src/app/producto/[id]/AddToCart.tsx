'use client';
import { useState } from 'react';
import { addToCart } from '@/lib/cart';
export default function AddToCart({ productId, stock, variants }: { productId: string; stock: number; variants: any[] }) {
  const [qty, setQty] = useState(1); const [variant, setVariant] = useState<string | null>(variants[0]?.id ?? null); const [ok, setOk] = useState(false);
  return (<div className="mt-6 space-y-3">
    {variants.length > 0 && <label><span className="label">Variante</span><select className="input" value={variant ?? ''} onChange={e => setVariant(e.target.value)}>{variants.map(v => <option key={v.id} value={v.id}>{v.name}: {v.value} {Number(v.price_adjustment) ? `(+$${v.price_adjustment})` : ''}</option>)}</select></label>}
    <label><span className="label">Cantidad</span><input type="number" min={1} max={Math.max(1, stock)} value={qty} onChange={e => setQty(Math.max(1, Number(e.target.value)))} className="input w-28" /></label>
    <button disabled={stock <= 0} className="btn-primary" onClick={() => { addToCart({ product_id: productId, variant_id: variant, quantity: qty }); setOk(true); }}>Agregar al carrito</button>
    {ok && <p className="text-green-700 font-semibold">✓ Agregado. Ve a tu carrito para terminar la compra.</p>}
  </div>);
}
