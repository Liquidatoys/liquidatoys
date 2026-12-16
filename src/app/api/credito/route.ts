import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-server';
import { priceCart } from '@/lib/cart-totals';
import { creditDownPayment } from '@/lib/credit-coupon';

// POST /api/credito — solicitud de Crédito Liquidatoys (multipart).
// Solo compras mayores a $5,000. Enganche 10%, resto a semanas/quincenas/meses
// (mínimo 1 mes, máximo 12 meses). Por ahora todas las solicitudes quedan
// aprobadas mientras se afinan los detalles del crédito; no hay consulta
// real al Buró todavía. Identificación y selfie van a un bucket PRIVADO.
const RANGES: Record<string, [number, number]> = { semanas: [4, 52], quincenas: [2, 24], meses: [1, 12] };

export async function POST(req: Request) {
  try {
    const fd = await req.formData();
    const get = (k: string) => String(fd.get(k) ?? '').trim();
    const required = ['first_name', 'last_name', 'birth_date', 'phone', 'street', 'exterior', 'neighborhood', 'postal_code', 'state', 'email', 'schooling', 'occupation', 'monthly_income'];
    for (const k of required) if (!get(k)) return NextResponse.json({ error: `Falta ${k}` }, { status: 400 });
    if (!/^\d{5}$/.test(get('postal_code'))) return NextResponse.json({ error: 'CP inválido' }, { status: 400 });
    if (get('bureau_authorized') !== 'true') return NextResponse.json({ error: 'Falta autorizar la consulta al Buró de Crédito.' }, { status: 400 });
    if (get('mode') === 'directo') {
      // Solicitud sin carrito (botón «Solicita tu crédito»): solo se guarda
      // la solicitud aprobada por $25,400, sin crear pedido.
      const db = supabaseAdmin();
      const folio = `SOL-${new Date().toISOString().slice(0, 7).replace('-', '')}-${Math.floor(1000 + Math.random() * 9000)}`;
      const paths: Record<string, string | null> = { id_front: null, id_back: null, selfie: null };
      for (const key of Object.keys(paths)) {
        const file = fd.get(key) as File | null;
        if (!file || file.size === 0) continue;
        const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
        const path = `${folio}/${key}.${ext}`;
        let { error: upErr } = await db.storage.from('credit-applications').upload(path, file, { contentType: file.type || 'image/jpeg', upsert: true });
        if (upErr && /not found|bucket/i.test(upErr.message)) {
          await db.storage.createBucket('credit-applications', { public: false });
          ({ error: upErr } = await db.storage.from('credit-applications').upload(path, file, { contentType: file.type || 'image/jpeg', upsert: true }));
        }
        if (!upErr) paths[key] = path;
      }
      await db.from('credit_applications').insert({
        order_id: null, folio,
        first_name: get('first_name'), last_name: get('last_name'), birth_date: get('birth_date'),
        phone: get('phone'), email: get('email'), street: get('street'), exterior: get('exterior'),
        interior: get('interior') || null, neighborhood: get('neighborhood'), postal_code: get('postal_code'),
        state: get('state'), city: get('city') || null, schooling: get('schooling'), occupation: get('occupation'),
        monthly_income: Number(get('monthly_income')),
        id_front_path: paths.id_front, id_back_path: paths.id_back, selfie_path: paths.selfie,
        bureau_authorized: true, status: 'aprobado',
        total: 25400, down_payment: 0, financed_amount: 0,
        frequency: null, payments_count: null, payment_amount: null,
      });
      return NextResponse.json({ folio, approved_amount: 25400 });
    }
    const frequency = get('frequency');
    const count = Number(get('payments_count'));
    if (!RANGES[frequency] || count < RANGES[frequency][0] || count > RANGES[frequency][1]) {
      return NextResponse.json({ error: 'Plazo no válido: mínimo 1 mes y máximo 12 meses.' }, { status: 400 });
    }
    const items = JSON.parse(get('items') || '[]');
    if (!Array.isArray(items) || !items.length) return NextResponse.json({ error: 'Carrito vacío' }, { status: 400 });
    const totals = await priceCart(items, get('coupon') || null); // lanza error si falta stock
    if (totals.total <= 5000) return NextResponse.json({ error: 'El Crédito Liquidatoys solo está disponible para compras mayores a $5,000.' }, { status: 400 });
    const { downPayment } = creditDownPayment(totals.total, totals.items, get('coupon'));
    const financed = Math.round((totals.total - downPayment) * 100) / 100;
    const paymentAmount = Math.round((financed / count) * 100) / 100;

    const db = supabaseAdmin();
    const fullName = `${get('first_name')} ${get('last_name')}`;
    const folio = `LQ-${new Date().toISOString().slice(0, 7).replace('-', '')}-${Math.floor(1000 + Math.random() * 9000)}`;
    let { data: cust } = await db.from('customers').select('id').eq('email', get('email')).single();
    if (!cust) { const r = await db.from('customers').insert({ full_name: fullName, email: get('email'), phone: get('phone') }).select('id').single(); cust = r.data; }
    const { data: order, error } = await db.from('orders').insert({
      folio, customer_id: cust?.id, customer_name: fullName, customer_email: get('email'), customer_phone: get('phone'),
      shipping_postal_code: get('postal_code'), shipping_state: get('state'), shipping_city: get('city') || null, shipping_neighborhood: get('neighborhood'),
      shipping_street: get('street'), shipping_exterior: get('exterior'), shipping_interior: get('interior') || null, delivery_notes: null,
      subtotal: totals.subtotal, product_discount: totals.product_discount, coupon_code: totals.coupon_code,
      coupon_discount: totals.coupon_discount, shipping_cost: totals.shipping, total: totals.total,
      status: 'pending_payment', payment_status: 'pending', payment_method: 'Crédito Liquidatoys'
    }).select('id,folio').single();
    if (error || !order) throw new Error(error?.message ?? 'No se pudo crear el pedido');
    for (const it of totals.items) {
      await db.from('order_items').insert({ order_id: order.id, product_id: it.product_id, variant_id: it.variant_id ?? null, product_name: it.name, quantity: it.quantity, unit_price: it.price, unit_cost: it.cost, line_total: it.line_total });
      const { data: p } = await db.from('products').select('stock,sales_count').eq('id', it.product_id).single();
      await db.from('products').update({ stock: Math.max(0, (p?.stock ?? 0) - it.quantity), sales_count: (p?.sales_count ?? 0) + it.quantity }).eq('id', it.product_id);
      await db.from('inventory_movements').insert({ product_id: it.product_id, type: 'sale', quantity: -it.quantity, reason: `Venta a crédito pedido ${folio}`, order_id: order.id });
    }
    // El pago pendiente es el enganche, que se paga con QR en /pedido.
    await db.from('payments').insert({ order_id: order.id, provider: 'manual', status: 'pending', amount: downPayment });

    // Identificación y selfie al bucket PRIVADO credit-applications.
    const paths: Record<string, string | null> = { id_front: null, id_back: null, selfie: null };
    for (const key of Object.keys(paths)) {
      const file = fd.get(key) as File | null;
      if (!file || file.size === 0) continue;
      const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
      const path = `${folio}/${key}.${ext}`;
      let { error: upErr } = await db.storage.from('credit-applications').upload(path, file, { contentType: file.type || 'image/jpeg', upsert: true });
      if (upErr && /not found|bucket/i.test(upErr.message)) {
        await db.storage.createBucket('credit-applications', { public: false });
        ({ error: upErr } = await db.storage.from('credit-applications').upload(path, file, { contentType: file.type || 'image/jpeg', upsert: true }));
      }
      if (!upErr) paths[key] = path;
    }

    await db.from('credit_applications').insert({
      order_id: order.id, folio,
      first_name: get('first_name'), last_name: get('last_name'), birth_date: get('birth_date'),
      phone: get('phone'), email: get('email'), street: get('street'), exterior: get('exterior'),
      interior: get('interior') || null, neighborhood: get('neighborhood'), postal_code: get('postal_code'),
      state: get('state'), city: get('city') || null, schooling: get('schooling'), occupation: get('occupation'),
      monthly_income: Number(get('monthly_income')),
      id_front_path: paths.id_front, id_back_path: paths.id_back, selfie_path: paths.selfie,
      bureau_authorized: true, status: 'aprobado',
      total: totals.total, down_payment: downPayment, financed_amount: financed,
      frequency, payments_count: count, payment_amount: paymentAmount,
    });
    return NextResponse.json({ folio, total: totals.total, down_payment: downPayment });
  } catch (e: any) { return NextResponse.json({ error: e.message ?? 'Error al procesar el crédito' }, { status: 400 }); }
}
