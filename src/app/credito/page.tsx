'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getCart, clearCart } from '@/lib/cart';
import { fmtMXN } from '@/lib/money';
import { creditDownPayment } from '@/lib/credit-coupon';

type Frequency = 'semanas' | 'quincenas' | 'meses';
const RANGES: Record<Frequency, [number, number]> = { semanas: [4, 52], quincenas: [2, 24], meses: [1, 12] };
const FREQ_LABEL: Record<Frequency, string> = { semanas: 'Semanas', quincenas: 'Quincenas', meses: 'Meses' };

export default function Credito() {
  const [step, setStep] = useState(1);
  const [photoStep, setPhotoStep] = useState(0); // 0 aviso, 1 frente, 2 reverso, 3 selfie
  const [summary, setSummary] = useState<any>(null);
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [d, setD] = useState({ first_name: '', last_name: '', birth_date: '', phone: '', street: '', exterior: '', interior: '', neighborhood: '', postal_code: '', state: '', city: '', email: '', schooling: '', occupation: '', monthly_income: '' });
  const [files, setFiles] = useState<{ id_front: File | null; id_back: File | null; selfie: File | null }>({ id_front: null, id_back: null, selfie: null });
  const [bureau, setBureau] = useState(false);
  const [progress, setProgress] = useState(0);
  const [coupon, setCoupon] = useState('');
  const [directo, setDirecto] = useState(false);
  const [directSent, setDirectSent] = useState(false);
  const [frequency, setFrequency] = useState<Frequency>('meses');
  const [count, setCount] = useState(3);
  const set = (k: string) => (e: any) => setD({ ...d, [k]: e.target.value });

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('directo') === '1') setDirecto(true);
    let savedCoupon = '';
    try {
      const raw = sessionStorage.getItem('lq_credit_checkout');
      if (raw) {
        const c = JSON.parse(raw);
        savedCoupon = String(c.coupon ?? '').trim();
        if (savedCoupon) setCoupon(savedCoupon);
        const parts = String(c.full_name ?? '').trim().split(/\s+/);
        setD(prev => ({
          ...prev,
          first_name: parts[0] ?? '', last_name: parts.slice(1).join(' '),
          phone: c.phone ?? '', email: c.email ?? '', street: c.street ?? '', exterior: c.exterior ?? '',
          interior: c.interior ?? '', neighborhood: c.neighborhood ?? '', postal_code: c.postal_code ?? '',
          state: c.state ?? '', city: c.city ?? '',
        }));
      }
    } catch {}
    (async () => {
      const items = getCart();
      if (!items.length) return;
      const res = await fetch('/api/checkout/quote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items, coupon: savedCoupon || null }) });
      const j = await res.json(); if (res.ok) setSummary(j.totals);
    })();
  }, []);

  useEffect(() => {
    if (step !== 4) return;
    setProgress(0);
    const started = Date.now();
    const id = setInterval(() => {
      const pct = Math.min(100, Math.floor(((Date.now() - started) / 15000) * 100));
      setProgress(pct);
      if (pct >= 100) { clearInterval(id); setStep(5); }
    }, 200);
    return () => clearInterval(id);
  }, [step]);

  const total = Number(summary?.total ?? 0);
  const { downPayment: enganche, eligibleUnits, couponApplied, ps5Promo } = creditDownPayment(total, summary?.items ?? [], coupon);
  const financed = Math.round((total - enganche) * 100) / 100;
  const payment = count > 0 ? Math.round((financed / count) * 100) / 100 : 0;

  function nextFromData(e: React.FormEvent) {
    e.preventDefault();
    const required: [string, string][] = [['first_name', 'nombre'], ['last_name', 'apellidos'], ['birth_date', 'fecha de nacimiento'], ['phone', 'teléfono'], ['street', 'calle'], ['exterior', 'número'], ['neighborhood', 'colonia'], ['postal_code', 'código postal'], ['state', 'Estado'], ['email', 'correo electrónico'], ['schooling', 'escolaridad'], ['occupation', 'ocupación'], ['monthly_income', 'ingresos mensuales']];
    for (const [k, label] of required) if (!String((d as any)[k]).trim()) { setMsg(`Falta ${label}.`); return; }
    if (!/^\d{5}$/.test(d.postal_code)) { setMsg('El código postal debe tener 5 dígitos.'); return; }
    setMsg(''); setStep(2);
  }
  function nextFromPhotos() {
    if (!files.id_front || !files.id_back) { setMsg('Sube la foto de tu identificación por ambos lados.'); return; }
    if (!files.selfie) { setMsg('Falta tu selfie de verificación.'); return; }
    setMsg(''); setStep(3);
  }
  async function submitDirect() {
    if (directSent) return;
    setDirectSent(true);
    const fd = new FormData();
    Object.entries(d).forEach(([k, v]) => fd.append(k, v));
    fd.append('bureau_authorized', String(bureau));
    fd.append('mode', 'directo');
    if (files.id_front) fd.append('id_front', files.id_front);
    if (files.id_back) fd.append('id_back', files.id_back);
    if (files.selfie) fd.append('selfie', files.selfie);
    try { await fetch('/api/credito', { method: 'POST', body: fd }); } catch {}
  }
  useEffect(() => { if (directo && step === 5) submitDirect(); }, [directo, step]);

  async function finish() {
    setLoading(true); setMsg('');
    const items = getCart();
    const fd = new FormData();
    Object.entries(d).forEach(([k, v]) => fd.append(k, v));
    fd.append('bureau_authorized', String(bureau));
    fd.append('frequency', frequency);
    fd.append('payments_count', String(count));
    fd.append('items', JSON.stringify(items));
    fd.append('coupon', coupon);
    if (files.id_front) fd.append('id_front', files.id_front);
    if (files.id_back) fd.append('id_back', files.id_back);
    if (files.selfie) fd.append('selfie', files.selfie);
    const res = await fetch('/api/credito', { method: 'POST', body: fd });
    const j = await res.json(); setLoading(false);
    if (!res.ok) { setMsg(j.error ?? 'No se pudo procesar tu crédito'); return; }
    clearCart();
    window.location.href = `/pedido/${j.folio}?email=${encodeURIComponent(d.email)}`;
  }

  const captureScreen = (key: 'id_front' | 'id_back' | 'selfie', title: string, hint: string, capture: string, onNext: () => void, onBack: () => void) => (
    <div className="card p-5 mt-4 space-y-3 text-center">
      <p className="font-black text-lg">{title}</p>
      <p className="text-sm text-gray-600">{hint}</p>
      {files[key] && <img src={URL.createObjectURL(files[key] as File)} alt="" className="w-full max-h-64 object-cover rounded-xl" />}
      <label className="block bg-[#FF791F] text-white font-black py-3 rounded-xl cursor-pointer">
        {files[key] ? '📷 Tomar otra foto' : '📷 Tomar foto'}
        <input type="file" accept="image/*" {...({ capture } as any)} className="hidden"
          onChange={e => setFiles({ ...files, [key]: e.target.files?.[0] ?? null })} />
      </label>
      <div className="flex gap-2">
        <button onClick={onBack} className="bg-gray-200 px-4 py-2 rounded-xl font-bold">Atrás</button>
        <button disabled={!files[key]} onClick={onNext} className="btn-primary flex-1 disabled:opacity-50">Se ve bien, continuar</button>
      </div>
    </div>
  );

  return (<main className="max-w-2xl mx-auto px-4 py-6">
    <h1 className="text-2xl font-black">💳 Crédito Liquidatoys</h1>
    <p className="text-sm text-gray-600 mt-1">{directo ? 'Solicita tu crédito y descubre si aplicas, sin armar tu carrito. Compra en hasta 12 meses sin tarjeta de crédito.' : 'Compra en hasta 12 meses sin tarjeta de crédito. Solo disponible para compras mayores a $5,000.'}</p>
    {msg && <p className="bg-red-100 text-red-800 p-3 rounded-xl mt-3">{msg}</p>}

    {step === 1 && (
      <form onSubmit={nextFromData} className="card p-5 mt-4 space-y-3">
        <p className="font-black text-lg">Tus datos</p>
        <div className="grid grid-cols-2 gap-3">
          <label><span className="label">Nombre *</span><input required className="input" value={d.first_name} onChange={set('first_name')} /></label>
          <label><span className="label">Apellidos *</span><input required className="input" value={d.last_name} onChange={set('last_name')} /></label>
          <label><span className="label">Fecha de nacimiento *</span><input required type="date" className="input" value={d.birth_date} onChange={set('birth_date')} /></label>
          <label><span className="label">Teléfono *</span><input required className="input" value={d.phone} onChange={set('phone')} /></label>
        </div>
        <label><span className="label">Calle *</span><input required className="input" value={d.street} onChange={set('street')} /></label>
        <div className="grid grid-cols-2 gap-3">
          <label><span className="label">Número exterior *</span><input required className="input" value={d.exterior} onChange={set('exterior')} /></label>
          <label><span className="label">Número interior</span><input className="input" value={d.interior} onChange={set('interior')} /></label>
          <label><span className="label">Colonia *</span><input required className="input" value={d.neighborhood} onChange={set('neighborhood')} /></label>
          <label><span className="label">Código postal *</span><input required pattern="\d{5}" className="input" value={d.postal_code} onChange={set('postal_code')} /></label>
          <label><span className="label">Estado *</span><input required className="input" value={d.state} onChange={set('state')} /></label>
          <label><span className="label">Municipio</span><input className="input" value={d.city} onChange={set('city')} /></label>
        </div>
        <label><span className="label">Correo electrónico *</span><input required type="email" className="input" value={d.email} onChange={set('email')} /></label>
        <div className="grid grid-cols-2 gap-3">
          <label><span className="label">Escolaridad *</span>
            <select required className="input" value={d.schooling} onChange={set('schooling')}>
              <option value="">Selecciona…</option>
              <option>Primaria</option><option>Secundaria</option><option>Preparatoria</option><option>Licenciatura</option><option>Posgrado</option>
            </select></label>
          <label><span className="label">Ocupación *</span><input required className="input" value={d.occupation} onChange={set('occupation')} /></label>
          <label><span className="label">Ingresos mensuales *</span><input required type="number" min="0" step="0.01" className="input" value={d.monthly_income} onChange={set('monthly_income')} placeholder="$" /></label>
        </div>
        <button className="btn-primary">Continuar</button>
      </form>
    )}

    {step === 2 && photoStep === 0 && (
      <div className="card p-8 mt-4 text-center space-y-4">
        <p className="text-5xl">🪪</p>
        <p className="font-black text-xl">Vamos a verificar tu identidad</p>
        <p className="text-sm text-gray-600">Debes tener lista tu identificación. Te vamos a pedir foto del frente, del reverso y una selfie.</p>
        <div className="flex gap-2">
          <button onClick={() => setStep(1)} className="bg-gray-200 px-4 py-2 rounded-xl font-bold">Atrás</button>
          <button onClick={() => { setMsg(''); setPhotoStep(1); }} className="btn-primary flex-1">Continuar</button>
        </div>
      </div>
    )}
    {step === 2 && photoStep === 1 && captureScreen('id_front', 'Toma foto del frente de tu identificación', 'Que se vea completa, sin reflejos y con buena luz.', 'environment', () => setPhotoStep(2), () => setPhotoStep(0))}
    {step === 2 && photoStep === 2 && captureScreen('id_back', 'Ahora el reverso de tu identificación', 'Voltea tu identificación y toma la foto del reverso.', 'environment', () => setPhotoStep(3), () => setPhotoStep(1))}
    {step === 2 && photoStep === 3 && captureScreen('selfie', 'Por último, tu selfie de verificación', 'Mira a la cámara, con buena luz y sin gorra ni lentes de sol.', 'user', nextFromPhotos, () => setPhotoStep(2))}

    {step === 3 && (
      <div className="card p-5 mt-4 space-y-3">
        <p className="font-black text-lg">Autorización de consulta</p>
        <p className="text-sm text-gray-700">Autorizo a Liquidatoys a consultar mi historial crediticio en el Buró de Crédito para evaluar mi solicitud de Crédito Liquidatoys.</p>
        <label className="flex gap-3 p-3 rounded-xl border-2 border-gray-200 cursor-pointer">
          <input type="checkbox" checked={bureau} onChange={e => setBureau(e.target.checked)} className="mt-1" />
          <span><b>Autorizar consulta</b><br /><span className="text-sm text-gray-600">Acepto que se consulte mi Buró de Crédito.</span></span>
        </label>
        <div className="flex gap-2">
          <button onClick={() => setStep(2)} className="bg-gray-200 px-4 py-2 rounded-xl font-bold">Atrás</button>
          <button disabled={!bureau} onClick={() => { setMsg(''); setStep(4); }} className="btn-primary flex-1 disabled:opacity-50">Validar mi información</button>
        </div>
      </div>
    )}

    {step === 4 && (
      <div className="card p-8 mt-4 text-center space-y-4">
        <p className="font-black text-lg">Validando tu información…</p>
        <div className="w-full bg-gray-200 rounded-full h-4 overflow-hidden">
          <div className="bg-[#D92332] h-4 rounded-full transition-all" style={{ width: `${progress}%` }} />
        </div>
        <p className="text-sm text-gray-600">{progress < 40 ? 'Revisando tus datos…' : progress < 75 ? 'Consultando tu historial…' : 'Casi listo…'}</p>
        <p className="font-black tabular-nums">{progress}%</p>
      </div>
    )}

    {step === 5 && (
      <div className="card p-8 mt-4 text-center space-y-4">
        <p className="text-5xl">🎉</p>
        <p className="font-black text-2xl text-green-700">¡Crédito aprobado!</p>
        <p className="text-sm text-gray-600">Monto aprobado</p>
        <p className="font-black text-4xl text-[#D92332] -mt-3">$25,400</p>
        {directo ? (<>
          <p className="text-sm text-gray-600">Ya tienes tu Crédito Liquidatoys aprobado. Elige tus productos, agrégalos al carrito y al pagar selecciona Crédito Liquidatoys.</p>
          <Link href="/catalogo" className="btn-primary block">Seguir comprando</Link>
        </>) : (<>
          <p className="text-sm text-gray-600">Tu Crédito Liquidatoys fue aprobado. Ahora elige tus plazos y paga tu enganche para procesar tu compra.</p>
          <button onClick={() => setStep(6)} className="btn-primary">Finalizar compra</button>
        </>)}
      </div>
    )}

    {step === 6 && (
      <div className="card p-5 mt-4 space-y-4">
        <p className="font-black text-lg">Elige tus plazos</p>
        <div className="bg-red-50 border border-red-200 rounded-xl p-3 space-y-1">
          <p className="flex justify-between"><span>Total de tu compra</span><b>{fmtMXN(total)}</b></p>
          <p className="flex justify-between"><span>Pago inicial{ps5Promo ? ' (promo PS5)' : couponApplied ? ' (cupón ENG250)' : ' (10%)'}</span><b>{fmtMXN(enganche)}</b></p>
          {ps5Promo && <p className="text-sm text-green-700">🎮 Promo PS5: pago inicial de solo $250 por cada producto de tu carrito.</p>}
          {!ps5Promo && couponApplied && <p className="text-sm text-green-700">🎟️ Cupón ENG250 aplicado: enganche de $250 por cada producto mayor a $5,000 ({eligibleUnits} en tu compra).</p>}
          <p className="flex justify-between"><span>A financiar</span><b>{fmtMXN(financed)}</b></p>
        </div>
        <div>
          <span className="label">¿Cómo quieres pagar?</span>
          <div className="grid grid-cols-3 gap-2 mt-1">
            {(Object.keys(RANGES) as Frequency[]).map(f => (
              <button key={f} type="button" onClick={() => { setFrequency(f); setCount(Math.min(Math.max(count, RANGES[f][0]), RANGES[f][1])); }}
                className={`p-3 rounded-xl border-2 font-bold ${frequency === f ? 'border-[#D92332] bg-red-50' : 'border-gray-200 bg-white'}`}>{FREQ_LABEL[f]}</button>
            ))}
          </div>
        </div>
        <label><span className="label">Número de pagos ({FREQ_LABEL[frequency].toLowerCase()})</span>
          <select className="input" value={count} onChange={e => setCount(Number(e.target.value))}>
            {Array.from({ length: RANGES[frequency][1] - RANGES[frequency][0] + 1 }, (_, i) => RANGES[frequency][0] + i).map(n => (
              <option key={n} value={n}>{n} {frequency === 'meses' ? (n === 1 ? 'mes' : 'meses') : frequency}</option>
            ))}
          </select>
        </label>
        <p className="text-sm text-gray-600">Mínimo 1 mes y máximo 12 meses.</p>
        <div className="bg-yellow-100 rounded-xl p-4 text-center">
          <p className="text-sm">Pagarías</p>
          <p className="font-black text-3xl">{fmtMXN(payment)}</p>
          <p className="text-sm">{frequency === 'semanas' ? 'por semana' : frequency === 'quincenas' ? 'por quincena' : 'por mes'}, en {count} pagos, ya descontando tu enganche.</p>
        </div>
        <button disabled={loading} onClick={finish} className="btn-primary">{loading ? 'Procesando…' : 'Continuar al pago del enganche'}</button>
      </div>
    )}
    <p className="text-xs text-gray-500 mt-4">Tus datos e identificación se guardan de forma privada y solo los revisa Liquidatoys para tu crédito. <Link href="/catalogo" className="text-[#D92332] font-bold">Ver catálogo</Link></p>
  </main>);
}
