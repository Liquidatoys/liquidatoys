import { createClient } from '@supabase/supabase-js';

// SOLO en Server Components / Route Handlers / Server Actions. Nunca importar en cliente.
export function supabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  if (!url || !key) throw new Error('Faltan variables de Supabase en el servidor (.env.local)');
  return createClient(url, key, { auth: { persistSession: false } });
}
export function supabaseServer() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
}
