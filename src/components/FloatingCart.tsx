'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { cartCount } from '@/lib/cart';

export default function FloatingCart() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const u = () => setCount(cartCount());
    u();
    window.addEventListener('lq-cart', u);
    window.addEventListener('storage', u);
    return () => {
      window.removeEventListener('lq-cart', u);
      window.removeEventListener('storage', u);
    };
  }, []);
  return (
    <Link
      href="/carrito"
      aria-label={`Ir al carrito, ${count} productos`}
      className="fixed bottom-4 right-4 z-50 flex items-center gap-2 bg-[#D92332] text-white px-4 py-3 rounded-full font-bold shadow-lg shadow-black/30"
    >
      <span className="text-xl">🛒</span>
      <span>Carrito</span>
      <span className="bg-white text-[#D92332] text-xs font-black px-2 py-0.5 rounded-full">{count}</span>
    </Link>
  );
}
