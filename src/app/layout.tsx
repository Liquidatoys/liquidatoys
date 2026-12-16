import './globals.css';
import Link from 'next/link';
import Header from '@/components/Header';
import FloatingCart from '@/components/FloatingCart';
import FloatingCredit from '@/components/FloatingCredit';
import { Analytics } from '@vercel/analytics/react';
import type { Metadata } from 'next';
export const metadata: Metadata = { title: 'liquidatoys — ¡Encuentra más, paga menos!', description: 'Tienda de liquidaciones y ofertas en México. Tecnología, hogar, herramientas, juguetes y más.' };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="es-MX"><body>
    <Header />{children}
    <FloatingCart />
    <FloatingCredit />
    <Analytics />
    <footer className="bg-[#252A35] text-white mt-12"><div className="max-w-7xl mx-auto px-4 py-10 grid md:grid-cols-3 gap-8 text-sm">
      <div><p className="font-black text-xl">liquidatoys</p><p>¡Encuentra más, paga menos!</p><p className="text-gray-400 mt-2">Envíos a todo México. Compra como invitado, sin crear cuenta.</p></div>
      <div><p className="font-bold mb-2">Ayuda</p><p>Envíos y entregas<br />Devoluciones<br />Rastrear pedido: /rastreo<br />Contacto: contacto@liquidatoys.mx</p></div>
      <div><p className="font-bold mb-2">Políticas</p><p>Privacidad<br />Términos de compra<br />Pago en efectivo con QR</p></div>
    </div><p className="text-center text-xs text-gray-400 pb-2"><Link href="/admin">Admin</Link></p><p className="text-center text-xs text-gray-400 pb-6">© liquidatoys — Precios en MXN.</p></footer>
  </body></html>);
}
