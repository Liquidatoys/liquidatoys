import { NextResponse } from 'next/server';
import { priceCart } from '@/lib/cart-totals';
export async function POST(req: Request) {
  try { const body = await req.json(); const totals = await priceCart(body.items ?? [], body.coupon ?? null);
    // El costo de compra es privado: nunca sale al navegador.
    const safe = { ...totals, items: totals.items.map(({ cost, ...rest }) => rest) };
    return NextResponse.json({ totals: safe }); }
  catch (e: any) { return NextResponse.json({ error: e.message ?? 'Error al cotizar' }, { status: 400 }); }
}
