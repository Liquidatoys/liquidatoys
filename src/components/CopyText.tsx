'use client';
import { useState } from 'react';
export default function CopyText({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try { await navigator.clipboard.writeText(text); } catch { /* portapapeles no disponible */ }
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
      className="text-sm font-bold text-[#D92332] underline"
    >
      {copied ? 'Copiado ✓' : 'Copiar'}
    </button>
  );
}
