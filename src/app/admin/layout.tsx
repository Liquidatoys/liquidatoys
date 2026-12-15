import Link from 'next/link';
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const links = [['Dashboard', '/admin'], ['Productos', '/admin/productos'], ['Categorías', '/admin/categorias'], ['Inventario', '/admin/inventario'], ['Pedidos', '/admin/pedidos'], ['Créditos', '/admin/creditos'], ['Promociones', '/admin/promociones'], ['Reportes', '/admin/reportes'], ['Configuración', '/admin/configuracion']];
  return (<div className="max-w-7xl mx-auto px-4 py-6"><h1 className="text-2xl font-black">Panel de administración</h1>
    <nav className="flex flex-wrap gap-2 mt-3">{links.map(([t, h]) => <Link key={h} href={h} className="bg-white border px-3 py-2 rounded-full text-sm font-semibold">{t}</Link>)}<Link href="/" className="px-3 py-2 text-sm">← Ver tienda</Link></nav>
    <div className="mt-6">{children}</div></div>);
}
