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
