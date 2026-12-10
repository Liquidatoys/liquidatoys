'use client';
import { useEffect, useState } from 'react';

// Las ofertas se actualizan manualmente a las 00:00, 06:00, 12:00 y 18:00.
// El contador siempre arranca en 06:00:00 y cuenta hacia la próxima actualización.
const RESET_HOURS = [0, 6, 12, 18];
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

export default function CountdownBanner() {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setLeft(secondsToNextReset(new Date()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  const h = left == null ? 6 : Math.floor(left / 3600);
  const m = left == null ? 0 : Math.floor((left % 3600) / 60);
  const s = left == null ? 0 : left % 60;
  const boxes: [string, string][] = [[pad(h), 'Horas'], [pad(m), 'Minutos'], [pad(s), 'Segundos']];
  return (
    <section className="relative overflow-hidden rounded-3xl mt-4 text-white" style={{ background: 'linear-gradient(120deg, #2b1a0e 0%, #3d1a12 45%, #12291a 100%)' }}>
      <img src="/banner-santa.png" alt="" aria-hidden className="hidden md:block absolute left-0 top-0 h-full w-[300px] object-cover" style={{ maskImage: 'linear-gradient(to right, black 55%, transparent 98%)', WebkitMaskImage: 'linear-gradient(to right, black 55%, transparent 98%)' }} />
      <img src="/banner-arbol.png" alt="" aria-hidden className="hidden md:block absolute right-0 top-0 h-full w-[220px] object-cover" style={{ maskImage: 'linear-gradient(to left, black 55%, transparent 98%)', WebkitMaskImage: 'linear-gradient(to left, black 55%, transparent 98%)' }} />
      <div className="md:hidden relative h-28 overflow-hidden" aria-hidden>
        <img src="/banner-santa.png" alt="" className="absolute left-0 top-0 h-full w-1/2 object-cover object-top" />
        <img src="/banner-arbol.png" alt="" className="absolute right-0 top-0 h-full w-1/2 object-cover object-top" />
        <div className="absolute inset-x-0 bottom-0 h-10" style={{ background: 'linear-gradient(to top, #2b1a0e, transparent)' }} />
      </div>
      <div className="relative px-4 py-8 md:py-10 text-center">
        <p className="text-3xl md:text-5xl font-black leading-tight drop-shadow">
          <span className="text-white">Las ofertas</span>{' '}
          <span className="text-[#FFC928]">terminan en:</span>
        </p>
        <div className="flex justify-center items-start gap-2 md:gap-3 mt-5">
          {boxes.map(([v, label], i) => (
            <div key={label} className="flex items-start gap-2 md:gap-3">
              <div className="rounded-2xl px-3 py-2 md:px-5 md:py-3 text-center border-2 border-[#FFC928] shadow-lg" style={{ background: 'linear-gradient(180deg, #D92332 0%, #8f101c 100%)' }}>
                <p className="text-4xl md:text-6xl font-black leading-none tabular-nums">{v}</p>
                <p className="text-xs md:text-base font-bold mt-1">{label}</p>
              </div>
              {i < 2 && <span className="text-3xl md:text-5xl font-black text-[#FFC928] mt-2 md:mt-4">:</span>}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
