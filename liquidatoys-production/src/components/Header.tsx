'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { cartCount } from '@/lib/cart';
export default function Header() {
  const [count, setCount] = useState(0);
  useEffect(() => { const u = () => setCount(cartCount()); u(); window.addEventListener('lq-cart', u); window.addEventListener('storage', u); return () => { window.removeEventListener('lq-cart', u); }; }, []);
  return (<header className="sticky top-0 z-50 bg-[#252A35] text-white">
    <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-3">
      <Link href="/" className="text-2xl font-black">liquid<span className="text-[#FFC928]">a</span>toys <span className="hidden sm:inline text-xs font-normal text-gray-300">¡Encuentra más, paga menos!</span></Link>
      <form action="/catalogo" className="flex-1 hidden md:flex"><input name="q" placeholder="Buscar productos…" className="flex-1 rounded-l-xl px-3 py-2 text-black" /><button className="bg-[#FF791F] px-4 rounded-r-xl font-bold">Buscar</button></form>
      <nav className="flex gap-4 text-sm font-semibold"><Link href="/catalogo">Catálogo</Link><Link href="/rastreo">Rastrear pedido</Link><Link href="/admin">Admin</Link></nav>
      <Link href="/carrito" className="bg-[#D92332] px-3 py-2 rounded-xl font-bold">🛒 Carrito ({count})</Link>
    </div>
    <form action="/catalogo" className="md:hidden px-4 pb-3 flex"><input name="q" placeholder="Buscar…" className="flex-1 rounded-l-xl px-3 py-2 text-black" /><button className="bg-[#FF791F] px-4 rounded-r-xl font-bold">Buscar</button></form>
  </header>);
}
