import { NextResponse } from 'next/server';
import { priceCart } from '@/lib/cart-totals';
export async function POST(req: Request) {
  try { const body = await req.json(); const totals = await priceCart(body.items ?? [], body.coupon ?? null); return NextResponse.json({ totals }); }
  catch (e: any) { return NextResponse.json({ error: e.message ?? 'Error al cotizar' }, { status: 400 }); }
}
