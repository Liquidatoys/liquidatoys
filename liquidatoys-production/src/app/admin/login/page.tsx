'use client';
import { useState } from 'react';
export default function AdminLogin() {
  const [pw, setPw] = useState(''); const [msg, setMsg] = useState('');
  async function submit(e: React.FormEvent) { e.preventDefault(); const r = await fetch('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pw }) }); if (r.ok) window.location.href = '/admin'; else setMsg('Clave incorrecta'); }
  return (<main className="max-w-sm mx-auto px-4 py-16"><h1 className="text-2xl font-black">Panel liquidatoys</h1><p className="text-sm text-gray-600">Acceso privado del administrador. La clave se define con ADMIN_PASSWORD_HASH en .env.local (ver README).</p>
    <form onSubmit={submit} className="card p-5 mt-4 space-y-3"><label><span className="label">Contraseña de admin</span><input type="password" required className="input" value={pw} onChange={e => setPw(e.target.value)} /></label>{msg && <p className="text-red-700">{msg}</p>}<button className="btn-primary">Entrar</button></form></main>);
}
