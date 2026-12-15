import { supabaseServer, supabaseAdmin } from '@/lib/supabase-server';
import { fmtMXN } from '@/lib/money';
import CopyText from '@/components/CopyText';
import { TRANSFER_BANK, TRANSFER_CLABE, CASH_ACCOUNT, CASH_ACCOUNT_NAME, CASH_PLACES, QR_PAYMENT_LEGEND, QR_PAYMENT_IMAGE, QR_PAYMENT_PLACES } from '@/lib/payment-details';
export default async function Pedido({ params, searchParams }: { params: { folio: string }; searchParams: { email?: string } }) {
  const db = supabaseServer();
  const { data: o } = await db.from('orders').select('*,order_items(*),shipments(*)').eq('folio', params.folio).single();
  if (!o || (searchParams.email && o.customer_email.toLowerCase() !== searchParams.email.toLowerCase())) {
    return (<main className="max-w-xl mx-auto px-4 py-10"><h1 className="text-xl font-black">Pedido no encontrado</h1><p>Verifica el folio y el correo usado en la compra, o usa /rastreo.</p></main>);
  }
  const isQr = String(o.payment_method ?? '').toLowerCase().includes('qr');
  const isCash = !isQr && String(o.payment_method ?? '').toLowerCase().includes('efectivo');
  const isTransfer = String(o.payment_method ?? '').toLowerCase().includes('transferencia');
  const isCredit = String(o.payment_method ?? '').toLowerCase().includes('crédito') || String(o.payment_method ?? '').toLowerCase().includes('credito');
  let credit: any = null;
  if (isCredit) {
    const { data } = await supabaseAdmin().from('credit_applications').select('*').eq('order_id', o.id).single();
    credit = data;
  }
  return (<main className="max-w-2xl mx-auto px-4 py-6"><h1 className="text-2xl font-black">Pedido {o.folio}</h1>
    <p className="mt-2">Estado del pedido: <b>{o.status}</b> · Pago: <b>{o.payment_status}</b> · Método: <b>{o.payment_method}</b></p>
    <p className="text-sm text-gray-600">Cliente: {o.customer_name} · {o.shipping_street} {o.shipping_exterior}, {o.shipping_neighborhood}, {o.shipping_city}, {o.shipping_state} CP {o.shipping_postal_code}</p>
    <div className="card p-4 mt-4">{o.order_items.map((i: any) => <p key={i.id} className="flex justify-between py-1"><span>{i.quantity} × {i.product_name}</span><b>{fmtMXN(Number(i.line_total))}</b></p>)}
      <p className="flex justify-between border-t pt-2 font-black"><span>Total a pagar</span><span>{fmtMXN(Number(o.total))}</span></p></div>
    {o.payment_status === 'pending' && isTransfer && (
      <div className="bg-yellow-100 p-4 rounded-xl mt-4">
        <p className="font-black">Paga por transferencia SPEI</p>
        <p className="text-sm mt-1">Banco: {TRANSFER_BANK}<br />CLABE: <b>{TRANSFER_CLABE}</b> <CopyText text={TRANSFER_CLABE} /><br />Monto: <b>{fmtMXN(Number(o.total))}</b><br />Concepto / referencia: <b>{o.folio}</b></p>
        <p className="text-sm mt-2">Haz la transferencia por el total exacto y pon tu folio en el concepto. Tu pedido se marca pagado cuando verifiquemos el depósito.</p>
      </div>
    )}
    {o.payment_status === 'pending' && isQr && (
      <div className="bg-yellow-100 p-4 rounded-xl mt-4">
        <p className="font-black text-lg">Total a pagar: {fmtMXN(Number(o.total))}</p>
        <p className="text-sm mt-1">{QR_PAYMENT_LEGEND}</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={QR_PAYMENT_IMAGE} alt="Código QR de pago Arcus Pay/Tapi Pay" className="w-full max-w-sm mx-auto mt-3 rounded-xl bg-white" />
        <p className="text-sm mt-3">Paga en cualquiera de estos establecimientos (la tienda cobra la comisión indicada):</p>
        <p className="text-sm mt-1">{QR_PAYMENT_PLACES.map(p => <span key={p.name} className="block">{p.name} — ${p.commission}.00 de comisión</span>)}</p>
        <p className="text-sm mt-2">Referencia: <b>{o.folio}</b>. Tu pedido se marca pagado cuando verifiquemos tu pago.</p>
      </div>
    )}
    {o.payment_status === 'pending' && isCash && (
      <div className="bg-yellow-100 p-4 rounded-xl mt-4">
        <p className="font-black">Paga tu depósito en efectivo</p>
        <p className="text-sm mt-1">Cuenta {CASH_ACCOUNT_NAME}: <b>{CASH_ACCOUNT}</b> <CopyText text={CASH_ACCOUNT} /><br />En: {CASH_PLACES.join(' · ')}<br />Monto: <b>{fmtMXN(Number(o.total))}</b><br />Referencia: <b>{o.folio}</b></p>
        <p className="text-sm mt-2">Deposita en efectivo el total exacto en cualquiera de esos establecimientos. Tu pedido se marca pagado cuando verifiquemos el depósito.</p>
      </div>
    )}
    {isCredit && credit && (
      <div className="bg-yellow-100 p-4 rounded-xl mt-4">
        <p className="font-black text-lg">Crédito Liquidatoys aprobado 🎉</p>
        <p className="text-sm mt-1">Total de tu compra: <b>{fmtMXN(Number(credit.total))}</b><br />
        Enganche (10%): <b>{fmtMXN(Number(credit.down_payment))}</b><br />
        A financiar: <b>{fmtMXN(Number(credit.financed_amount))}</b> en <b>{credit.payments_count} pagos {credit.frequency === 'semanas' ? 'semanales' : credit.frequency === 'quincenas' ? 'quincenales' : 'mensuales'}</b> de <b>{fmtMXN(Number(credit.payment_amount))}</b>.</p>
        {o.payment_status === 'pending' && (<>
          <p className="font-black text-lg mt-3">Enganche a pagar: {fmtMXN(Number(credit.down_payment))}</p>
          <p className="text-sm mt-1">{QR_PAYMENT_LEGEND}</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={QR_PAYMENT_IMAGE} alt="Código QR de pago Arcus Pay/Tapi Pay" className="w-full max-w-sm mx-auto mt-3 rounded-xl bg-white" />
          <p className="text-sm mt-3">Paga tu enganche en cualquiera de estos establecimientos (la tienda cobra la comisión indicada):</p>
          <p className="text-sm mt-1">{QR_PAYMENT_PLACES.map(p => <span key={p.name} className="block">{p.name} — ${p.commission}.00 de comisión</span>)}</p>
          <p className="text-sm mt-2">Referencia: <b>{o.folio}</b>. Tu compra se procesa cuando verifiquemos el pago de tu enganche.</p>
        </>)}
      </div>
    )}
    {o.shipments?.[0] && <p className="mt-4">Paquetería: {o.shipments[0].carrier ?? '—'} · Guía: {o.shipments[0].tracking_number ?? 'pendiente'} · Estado: {o.shipments[0].status}</p>}
  </main>);
}
