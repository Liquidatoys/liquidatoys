'use client';
import { useEffect, useState } from 'react';

// Contador de 3 horas: primer reinicio a las 14:00 y de ahí cada 3 horas
// (14:00, 17:00, 20:00, 23:00, 02:00, 05:00, 08:00, 11:00),
// siempre arrancando en 03:00:00.
const RESET_HOURS = [2, 5, 8, 11, 14, 17, 20, 23];
function secondsToNextReset(now: Date): number {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  for (const h of RESET_HOURS) {
    const t = new Date(today.getTime() + h * 3600 * 1000);
    if (t.getTime() > now.getTime()) return Math.floor((t.getTime() - now.getTime()) / 1000);
  }
  const t = new Date(today.getTime() + 24 * 3600 * 1000);
  return Math.floor((t.getTime() - now.getTime()) / 1000);
}
function pad(n: number) { return String(n).padStart(2, '0'); }

export default function ShippingBanner() {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setLeft(secondsToNextReset(new Date()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  const h = left == null ? 3 : Math.floor(left / 3600);
  const m = left == null ? 0 : Math.floor((left % 3600) / 60);
  const s = left == null ? 0 : left % 60;
  return (
    <section className="mt-4 rounded-2xl text-white px-4 py-3 md:px-6 md:py-4" style={{ background: 'linear-gradient(120deg, #D92332 0%, #FF791F 100%)' }}>
      <div className="flex flex-col md:flex-row items-center justify-center gap-1 md:gap-4 text-center">
        <p className="font-black text-base md:text-xl">🚚 Envío Gratis y entrega garantizada antes del 23 de dic, comprando en:</p>
        <p className="font-bold text-sm md:text-base"><span className="bg-black/25 rounded-lg px-2 py-1 font-black tabular-nums">{pad(h)}:{pad(m)}:{pad(s)}</span></p>
      </div>
    </section>
  );
}
