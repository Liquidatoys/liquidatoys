'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function FloatingCredit() {
  const pathname = usePathname() ?? '';
  if (pathname.startsWith('/admin') || pathname.startsWith('/credito')) return null;
  return (
    <Link href="/credito?directo=1"
      className="fixed bottom-5 left-4 z-50 bg-[#FF791F] text-white font-black px-4 py-3 rounded-full shadow-lg">
      💳 Solicita tu crédito
    </Link>
  );
}
