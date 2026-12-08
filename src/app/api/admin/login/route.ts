import { NextResponse } from 'next/server';
import { verifyAdminPassword, ADMIN_COOKIE, adminSessionValue } from '@/lib/auth';
export async function POST(req: Request) {
  const { password } = await req.json();
  if (!(await verifyAdminPassword(password))) return NextResponse.json({ error: 'Clave incorrecta' }, { status: 401 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, await adminSessionValue(), { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 8 });
  return res;
}
