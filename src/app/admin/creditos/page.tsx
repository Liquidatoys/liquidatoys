import { supabaseAdmin } from '@/lib/supabase-server';
import { fmtMXN } from '@/lib/money';
export const dynamic = 'force-dynamic';

export default async function AdminCreditos() {
  const db = supabaseAdmin();
  const { data: apps } = await db.from('credit_applications').select('*').order('created_at', { ascending: false });
  const withUrls: any[] = [];
  for (const a of apps ?? []) {
    const urls: Record<string, string | null> = {};
    for (const key of ['id_front_path', 'id_back_path', 'selfie_path']) {
      if (a[key]) {
        const { data } = await db.storage.from('credit-applications').createSignedUrl(a[key], 3600);
        urls[key] = data?.signedUrl ?? null;
      }
    }
    withUrls.push({ ...a, urls });
  }
  return (<div>
    <h2 className="font-black text-xl">Crédito Liquidatoys</h2>
    <p className="text-sm text-gray-600">Solicitudes de crédito. Por ahora todas quedan aprobadas mientras se afinan los detalles; todavía no hay consulta real al Buró. La identificación y la selfie están en un bucket privado y los enlaces de aquí caducan en 1 hora.</p>
    {(withUrls ?? []).length === 0 && <p className="mt-4">Todavía no hay solicitudes de crédito.</p>}
    <div className="space-y-4 mt-4">
      {withUrls.map(a => (
        <div key={a.id} className="card p-4">
          <p className="font-black">{a.first_name} {a.last_name} · <span className="text-green-700">{a.status}</span> · Pedido {a.folio}</p>
          <p className="text-sm text-gray-700 mt-1">
            Fecha de nacimiento: {a.birth_date ?? '—'} · Teléfono: {a.phone} · Correo: {a.email}<br />
            {a.street} {a.exterior}{a.interior ? ` int. ${a.interior}` : ''}, {a.neighborhood}, {a.city ?? ''} {a.state} CP {a.postal_code}<br />
            Escolaridad: {a.schooling} · Ocupación: {a.occupation} · Ingresos mensuales: {fmtMXN(Number(a.monthly_income ?? 0))}<br />
            Autorizó consulta al Buró: {a.bureau_authorized ? 'Sí' : 'No'}
          </p>
          {a.frequency ? (
          <p className="text-sm mt-2">
            Total: <b>{fmtMXN(Number(a.total))}</b> · Enganche: <b>{fmtMXN(Number(a.down_payment))}</b> ·
            A financiar: <b>{fmtMXN(Number(a.financed_amount))}</b> en <b>{a.payments_count} pagos {a.frequency === 'semanas' ? 'semanales' : a.frequency === 'quincenas' ? 'quincenales' : 'mensuales'}</b> de <b>{fmtMXN(Number(a.payment_amount))}</b>
          </p>
          ) : (
          <p className="text-sm mt-2">Solicitud directa (sin compra todavía) · Monto aprobado: <b>{fmtMXN(Number(a.total))}</b></p>
          )}
          <div className="flex gap-3 mt-3 flex-wrap">
            {a.urls.id_front_path && <a href={a.urls.id_front_path} target="_blank" rel="noreferrer" className="text-center"><img src={a.urls.id_front_path} alt="Identificación frente" className="w-28 h-28 object-cover rounded-xl border" /><span className="text-xs block mt-1">ID frente</span></a>}
            {a.urls.id_back_path && <a href={a.urls.id_back_path} target="_blank" rel="noreferrer" className="text-center"><img src={a.urls.id_back_path} alt="Identificación reverso" className="w-28 h-28 object-cover rounded-xl border" /><span className="text-xs block mt-1">ID reverso</span></a>}
            {a.urls.selfie_path && <a href={a.urls.selfie_path} target="_blank" rel="noreferrer" className="text-center"><img src={a.urls.selfie_path} alt="Selfie" className="w-28 h-28 object-cover rounded-xl border" /><span className="text-xs block mt-1">Selfie</span></a>}
          </div>
        </div>
      ))}
    </div>
  </div>);
}
