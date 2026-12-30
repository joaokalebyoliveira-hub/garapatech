-- GarapaTECH: schema inicial de pedidos.
-- Aplicar somente em um projeto Supabase dedicado à GarapaTECH.
-- Não executar no projeto de outro aplicativo.

create extension if not exists pgcrypto;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_email text not null,
  customer_name text,
  total_amount numeric(12, 2) not null check (total_amount > 0),
  status text not null default 'pending'
    check (status in ('pending', 'payment_pending', 'paid', 'cancelled', 'refunded', 'failed')),
  payment_provider text,
  payment_id text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id integer not null,
  product_name text not null,
  unit_price numeric(12, 2) not null check (unit_price >= 0),
  quantity integer not null check (quantity between 1 and 20),
  created_at timestamptz not null default now()
);

create index if not exists orders_created_at_idx on public.orders (created_at desc);
create index if not exists orders_customer_email_idx on public.orders (customer_email);
create index if not exists order_items_order_id_idx on public.order_items (order_id);

alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- Sem políticas públicas: somente o backend com credencial administrativa
-- poderá ler ou alterar pedidos. Nunca exponha a service role no navegador.
