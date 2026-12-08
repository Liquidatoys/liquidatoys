'use client';
export default function Rastreo() {
  return (<main className="max-w-xl mx-auto px-4 py-10"><h1 className="text-2xl font-black">Rastrear pedido</h1>
    <form action="/pedido/x" method="get" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); window.location.href = `/pedido/${f.get('folio')}?email=${encodeURIComponent(String(f.get('email')))}`; }} className="card p-5 mt-4 space-y-3">
      <label><span className="label">Folio (ej. LQ-202612-0001)</span><input name="folio" required className="input" /></label>
      <label><span className="label">Correo de la compra</span><input name="email" required type="email" className="input" /></label>
      <button className="btn-primary">Buscar pedido</button>
    </form></main>);
}
