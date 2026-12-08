// Admin simple por contraseña (hash SHA-256 en env). Para multi-usuario usa Supabase Auth + tabla admin_users.
// IMPORTANTE: este archivo lo importa el middleware, que corre en Edge.
// Por eso NO se puede usar `import { createHash } from 'crypto'` de Node:
// eso rompía /admin con 500 MIDDLEWARE_INVOCATION_FAILED.
// Se usa Web Crypto (crypto.subtle), disponible en Edge y en Node.
async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const hash = await globalThis.crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function hashPassword(pw: string) {
  return sha256Hex(pw);
}

export async function verifyAdminPassword(pw: string) {
  const expected = process.env.ADMIN_PASSWORD_HASH;
  if (!expected) return false;
  return (await hashPassword(pw)) === expected;
}

export const ADMIN_COOKIE = 'lq_admin';

export async function adminSessionValue() {
  return sha256Hex(
    `${process.env.NEXTAUTH_SECRET ?? ''}:${process.env.ADMIN_PASSWORD_HASH ?? ''}`,
  );
}
