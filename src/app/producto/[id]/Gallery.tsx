'use client';
import { useRef, useState } from 'react';

export default function Gallery({ images, name }: { images: string[]; name: string }) {
  const imgs =
    images.length > 0
      ? images.slice(0, 3)
      : ['https://placehold.co/800x800/D92332/FFFFFF?text=liquidatoys'];
  const [i, setI] = useState(0);
  const startX = useRef<number | null>(null);
  const prev = () => setI((v) => (v - 1 + imgs.length) % imgs.length);
  const next = () => setI((v) => (v + 1) % imgs.length);
  return (
    <div>
      <div
        className="relative"
        onTouchStart={(e) => { startX.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => {
          if (startX.current === null) return;
          const dx = e.changedTouches[0].clientX - startX.current;
          if (dx < -40) next();
          if (dx > 40) prev();
          startX.current = null;
        }}
      >
        <img src={imgs[i]} alt={name} className="w-full rounded-2xl bg-white aspect-square object-cover" />
        {imgs.length > 1 && (
          <>
            <button type="button" onClick={prev} aria-label="Foto anterior" className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/90 w-10 h-10 rounded-full text-xl font-black shadow">‹</button>
            <button type="button" onClick={next} aria-label="Foto siguiente" className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/90 w-10 h-10 rounded-full text-xl font-black shadow">›</button>
            <span className="absolute bottom-2 right-2 bg-black/70 text-white text-xs px-2 py-1 rounded-full">{i + 1} / {imgs.length}</span>
          </>
        )}
      </div>
      {imgs.length > 1 && (
        <div className="flex gap-2 mt-2 justify-center">
          {imgs.map((src, idx) => (
            <button key={idx} type="button" onClick={() => setI(idx)} aria-label={`Ver foto ${idx + 1}`}>
              <img src={src} alt="" className={`w-20 h-20 rounded-xl object-cover bg-white border-2 ${idx === i ? 'border-[#D92332]' : 'border-transparent'}`} />
            </button>
          ))}
          <div className="flex gap-1 items-center ml-1">
            {imgs.map((_, idx) => (
              <button key={idx} type="button" onClick={() => setI(idx)} aria-label={`Ir a foto ${idx + 1}`} className={`w-2 h-2 rounded-full ${idx === i ? 'bg-[#D92332]' : 'bg-gray-300'}`} />
            ))}
          </div>
        </div>
      )}
      {imgs.length > 1 && <p className="text-xs text-gray-500 text-center mt-2">Desliza para ver la siguiente foto ‹ ›</p>}
    </div>
  );
}
