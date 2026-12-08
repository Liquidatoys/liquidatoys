-- liquidatoys — PostgreSQL / Supabase
-- Ejecutar en: Supabase Dashboard > SQL Editor > New query (pegar todo y Run).
-- Los pedidos guardan precio y costo SNAPSHOT para que los reportes históricos no cambien.
create extension if not exists "pgcrypto";

create table if not exists categories (
  id uuid primary key default gen_random_uuid(),
  name text not null, slug text unique not null, description text,
  image_url text, sort_order int default 0, is_active boolean default true,
  created_at timestamptz default now(), updated_at timestamptz default now()
);
create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references categories(id) on delete set null,
  name text not null, slug text unique not null, description text,
  price numeric(12,2) not null check (price >= 0),
  compare_at_price numeric(12,2) check (compare_at_price is null or compare_at_price >= price),
  cost_price numeric(12,2) not null default 0 check (cost_price >= 0), -- PRIVADO: nunca exponer al público
  stock int not null default 0 check (stock >= 0),
  low_stock_threshold int not null default 5,
  sku text unique, is_active boolean default true, is_featured boolean default false,
  is_demo boolean default false, -- datos de demostración, eliminables
  sales_count int not null default 0,
  created_at timestamptz default now(), updated_at timestamptz default now()
);
create table if not exists product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  image_url text not null, alt_text text, sort_order int default 0,
  created_at timestamptz default now()
);
create table if not exists product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  name text not null, value text not null,
  price_adjustment numeric(12,2) not null default 0,
  stock int not null default 0 check (stock >= 0), sku text,
  created_at timestamptz default now(), updated_at timestamptz default now()
);
create table if not exists customers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null, email text not null, phone text,
  created_at timestamptz default now(), updated_at timestamptz default now()
);
create index if not exists idx_customers_email on customers(email);
create table if not exists customer_addresses (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers(id) on delete cascade,
  postal_code char(5) not null, state text not null, city text not null,
  neighborhood text not null, street text not null,
  exterior_number text not null, interior_number text, delivery_notes text,
  is_default boolean default false,
  created_at timestamptz default now(), updated_at timestamptz default now()
);
create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  folio text unique not null, -- LQ-202612-0001
  customer_id uuid references customers(id) on delete set null,
  customer_name text not null, customer_email text not null, customer_phone text,
  shipping_postal_code char(5) not null, shipping_state text not null, shipping_city text not null,
  shipping_neighborhood text not null, shipping_street text not null,
  shipping_exterior text not null, shipping_interior text, delivery_notes text,
  subtotal numeric(12,2) not null default 0, product_discount numeric(12,2) not null default 0,
  coupon_code text, coupon_discount numeric(12,2) not null default 0,
  shipping_cost numeric(12,2) not null default 0, total numeric(12,2) not null default 0,
  status text not null default 'pending_payment' check (status in ('pending_payment','paid','preparing','shipped','delivered','cancelled')),
  payment_status text not null default 'pending' check (payment_status in ('pending','approved','rejected','cancelled')),
  payment_method text default 'mercadopago',
  created_at timestamptz default now(), updated_at timestamptz default now()
);
create index if not exists idx_orders_folio on orders(folio);
create index if not exists idx_orders_email on orders(customer_email);
create index if not exists idx_orders_created on orders(created_at desc);
create table if not exists order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  variant_id uuid references product_variants(id) on delete set null,
  product_name text not null, variant_label text,
  quantity int not null check (quantity > 0),
  unit_price numeric(12,2) not null, -- snapshot precio de venta
  unit_cost numeric(12,2) not null,  -- snapshot costo de compra
  line_total numeric(12,2) not null,
  created_at timestamptz default now()
);
create table if not exists payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  provider text not null default 'mercadopago',
  provider_payment_id text, preference_id text,
  status text not null default 'pending' check (status in ('pending','approved','rejected','cancelled')),
  amount numeric(12,2) not null, raw_payload jsonb,
  created_at timestamptz default now(), updated_at timestamptz default now()
);
create index if not exists idx_payments_provider on payments(provider_payment_id);
create table if not exists inventory_movements (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  type text not null check (type in ('in','out','adjustment','sale')),
  quantity int not null, -- positivo en entradas, negativo en salidas/ventas
  reason text not null, order_id uuid references orders(id) on delete set null,
  created_by text, created_at timestamptz default now()
);
create index if not exists idx_inv_product on inventory_movements(product_id, created_at desc);
create table if not exists promotions (
  id uuid primary key default gen_random_uuid(),
  name text not null, description text, discount_type text not null check (discount_type in ('percent','fixed','special_price')),
  discount_value numeric(12,2) not null, valid_from timestamptz, valid_until timestamptz,
  is_active boolean default true, created_at timestamptz default now(), updated_at timestamptz default now()
);
create table if not exists coupons (
  id uuid primary key default gen_random_uuid(),
  code text unique not null, discount_type text not null check (discount_type in ('percent','fixed')),
  discount_value numeric(12,2) not null, min_purchase numeric(12,2) not null default 0,
  valid_from timestamptz, valid_until timestamptz, is_active boolean default true,
  created_at timestamptz default now(), updated_at timestamptz default now()
);
create table if not exists shipments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  carrier text, tracking_number text, status text not null default 'pending' check (status in ('pending','shipped','in_transit','delivered','cancelled')),
  shipped_at timestamptz, delivered_at timestamptz,
  created_at timestamptz default now(), updated_at timestamptz default now()
);
create table if not exists admin_users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null, password_hash text not null, role text not null default 'admin',
  created_at timestamptz default now(), updated_at timestamptz default now()
);

-- RLS básica: lectura pública SOLO de productos/categorías activos y sin costo.
alter table products enable row level security;
alter table categories enable row level security;
alter table product_images enable row level security;
create policy "public read active products" on products for select using (is_active = true);
create policy "public read categories" on categories for select using (is_active = true);
create policy "public read product images" on product_images for select using (true);
-- Las demás tablas quedan sin política pública: solo service_role (servidor) las toca.
-- IMPORTANTE: el costo (cost_price) nunca se selecciona en consultas públicas; ver src/app.
-- Índices de búsqueda
create index if not exists idx_products_name on products using gin (to_tsvector('spanish', name || ' ' || coalesce(description,'')));
create index if not exists idx_products_category on products(category_id);
create index if not exists idx_products_price on products(price);
