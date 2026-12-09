import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-server';
import { priceCart } from '@/lib/cart-totals';

// POST /api/checkout — crea el pedido con totales recalculados en servidor,
// verifica stock y descuenta inventario. NUNCA marca pagado aquí.
export async function POST(req: Request) {
  try {
    const b = await req.json();
    const required = ['full_name', 'email', 'phone', 'postal_code', 'state', 'city', 'neighborhood', 'street', 'exterior'];
    for (const k of required) if (!b[k]) return NextResponse.json({ error: `Falta ${k}` }, { status: 400 });
    if (!/^\d{5}$/.test(b.postal_code)) return NextResponse.json({ error: 'CP inválido' }, { status: 400 });
    if (!Array.isArray(b.items) || !b.items.length) return NextResponse.json({ error: 'Carrito vacío' }, { status: 400 });
    const totals = await priceCart(b.items, b.coupon ?? null); // lanza error si falta stock
    // Métodos de pago (los 3 por Mercado Pago, sin depósito directo a tarjetas):
    // tarjeta = crédito/débito; transferencia = SPEI; oxxo = efectivo en OXXO con ficha/código de barras.
    const method = ['tarjeta', 'transferencia', 'oxxo'].includes(b.payment_method) ? b.payment_method : 'tarjeta';
    const methodLabel =
      method === 'transferencia'
        ? 'Transferencia SPEI (Mercado Pago)'
        : method === 'oxxo'
          ? 'OXXO (Mercado Pago)'
          : 'Tarjeta (Mercado Pago)';
    const excludedTypes: Record<string, string[]> = {
      tarjeta: ['ticket', 'bank_transfer', 'account_money', 'atm'],
      transferencia: ['credit_card', 'debit_card', 'prepaid_card', 'ticket', 'account_money', 'atm'],
      oxxo: ['credit_card', 'debit_card', 'prepaid_card', 'bank_transfer', 'account_money', 'atm'],
    };
    const db = supabaseAdmin();
    const folio = `LQ-${new Date().toISOString().slice(0, 7).replace('-', '')}-${Math.floor(1000 + Math.random() * 9000)}`;
    let { data: cust } = await db.from('customers').select('id').eq('email', b.email).single();
    if (!cust) { const r = await db.from('customers').insert({ full_name: b.full_name, email: b.email, phone: b.phone }).select('id').single(); cust = r.data; }
    const { data: order, error } = await db.from('orders').insert({
      folio, customer_id: cust?.id, customer_name: b.full_name, customer_email: b.email, customer_phone: b.phone,
      shipping_postal_code: b.postal_code, shipping_state: b.state, shipping_city: b.city, shipping_neighborhood: b.neighborhood,
      shipping_street: b.street, shipping_exterior: b.exterior, shipping_interior: b.interior ?? null, delivery_notes: b.notes ?? null,
      subtotal: totals.subtotal, product_discount: totals.product_discount, coupon_code: totals.coupon_code,
      coupon_discount: totals.coupon_discount, shipping_cost: totals.shipping, total: totals.total,
      status: 'pending_payment', payment_status: 'pending', payment_method: methodLabel
    }).select('id,folio').single();
    if (error || !order) throw new Error(error?.message ?? 'No se pudo crear el pedido');
    // Items con snapshot de precio y costo + descuento de inventario + historial
    for (const it of totals.items) {
      await db.from('order_items').insert({ order_id: order.id, product_id: it.product_id, variant_id: it.variant_id ?? null, product_name: it.name, quantity: it.quantity, unit_price: it.price, unit_cost: it.cost, line_total: it.line_total });
      const { data: p } = await db.from('products').select('stock,sales_count').eq('id', it.product_id).single();
      await db.from('products').update({ stock: Math.max(0, (p?.stock ?? 0) - it.quantity), sales_count: (p?.sales_count ?? 0) + it.quantity }).eq('id', it.product_id);
      await db.from('inventory_movements').insert({ product_id: it.product_id, type: 'sale', quantity: -it.quantity, reason: `Venta pedido ${folio}`, order_id: order.id });
      // Nota: sales_count cuenta unidades vendidas (todos los pedidos creados); los reportes de ganancia usan solo pedidos pagados y el snapshot de order_items.
    }
    await db.from('payments').insert({ order_id: order.id, provider: 'mercadopago', status: 'pending', amount: totals.total });
    // Mercado Pago: crear preferencia (solo si hay token). Si no, el pedido queda pendiente y se paga/confirm a en admin.
    let init_point: string | null = null;
    if (process.env.MERCADOPAGO_ACCESS_TOKEN) {
      const { MercadoPagoConfig, Preference } = await import('mercadopago');
      const client = new MercadoPagoConfig({ accessToken: process.env.MERCADOPAGO_ACCESS_TOKEN });
      const pref = await new Preference(client).create({
        body: {
          items: totals.items.map(i => ({ id: i.product_id, title: i.name, quantity: i.quantity, unit_price: Number(i.price.toFixed(2)), currency_id: 'MXN' })),
          payer: { name: b.full_name, email: b.email, phone: { number: b.phone } },
          back_urls: { success: `${process.env.NEXT_PUBLIC_SITE_URL}/pedido/${folio}?email=${encodeURIComponent(b.email)}`, failure: `${process.env.NEXT_PUBLIC_SITE_URL}/checkout`, pending: `${process.env.NEXT_PUBLIC_SITE_URL}/pedido/${folio}?email=${encodeURIComponent(b.email)}` },
          notification_url: `${process.env.NEXT_PUBLIC_SITE_URL}/api/mercadopago/webhook`,
          external_reference: folio, auto_return: 'approved',
          payment_methods: {
            excluded_payment_types: excludedTypes[method].map((id) => ({ id })),
            // En OXXO solo queda el ticket de OXXO, sin PayCash.
            ...(method === 'oxxo' ? { excluded_payment_methods: [{ id: 'paycash' }] } : {}),
          }
        }
      });
      init_point = pref.init_point ?? null;
      await db.from('payments').update({ preference_id: pref.id }).eq('order_id', order.id);
    }
    return NextResponse.json({ folio, total: totals.total, init_point });
  } catch (e: any) { return NextResponse.json({ error: e.message ?? 'Error en checkout' }, { status: 400 }); }
}
