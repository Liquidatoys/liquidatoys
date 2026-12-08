import { createHash } from 'crypto';
// Admin simple por contraseña (hash SHA-256 en env). Para multi-usuario usa Supabase Auth + tabla admin_users.
export function hashPassword(pw: string) { return createHash('sha256').update(pw).digest('hex'); }
export function verifyAdminPassword(pw: string) {
  const expected = process.env.ADMIN_PASSWORD_HASH;
  if (!expected) return false;
  return hashPassword(pw) === expected;
}
export const ADMIN_COOKIE = 'lq_admin';
export function adminSessionValue() { return createHash('sha256').update(`${process.env.NEXTAUTH_SECRET ?? ''}:${process.env.ADMIN_PASSWORD_HASH ?? ''}`).digest('hex'); }
