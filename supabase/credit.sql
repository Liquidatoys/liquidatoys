-- Crédito Liquidatoys: solicitudes de crédito y bucket PRIVADO para
-- identificación y selfie (nunca público).
create table if not exists public.credit_applications (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.orders(id) on delete set null,
  folio text,
  first_name text not null,
  last_name text not null,
  birth_date date,
  phone text,
  email text,
  street text,
  exterior text,
  interior text,
  neighborhood text,
  postal_code text,
  state text,
  city text,
  schooling text,
  occupation text,
  monthly_income numeric,
  id_front_path text,
  id_back_path text,
  selfie_path text,
  bureau_authorized boolean not null default false,
  status text not null default 'aprobado',
  total numeric,
  down_payment numeric,
  financed_amount numeric,
  frequency text,
  payments_count int,
  payment_amount numeric,
  created_at timestamptz not null default now()
);

insert into storage.buckets (id, name, public)
values ('credit-applications', 'credit-applications', false)
on conflict (id) do nothing;

-- Seguridad: RLS en todas las tablas restantes (2026-12-15).
-- Solo product_variants necesita lectura pública (página de producto).
-- Todo lo demás lo lee/escribe la clave de servicio desde el servidor.
alter table public.product_variants enable row level security;
alter table public.customers enable row level security;
alter table public.customer_addresses enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.inventory_movements enable row level security;
alter table public.promotions enable row level security;
alter table public.coupons enable row level security;
alter table public.shipments enable row level security;
alter table public.admin_users enable row level security;

drop policy if exists "public read product variants" on public.product_variants;
create policy "public read product variants" on public.product_variants for select using (true);

-- El costo de compra es privado: que la clave pública no pueda leerlo.
revoke select (cost_price) on public.products from anon, authenticated;
