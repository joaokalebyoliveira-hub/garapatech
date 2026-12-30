-- GarapaTECH: schema inicial de pedidos.
-- Aplicar somente no projeto Supabase dedicado à GarapaTECH.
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

-- A função roda como service_role (SECURITY INVOKER), então concedemos
-- somente os privilégios necessários ao backend. anon/authenticated não recebem acesso.
grant select, insert on public.orders to service_role;
grant select, insert on public.order_items to service_role;

-- Criação atômica: pedido e itens são gravados na mesma transação.
-- A função executa com os privilégios do chamador. O backend usa service_role,
-- que já possui os privilégios necessários, sem elevar privilégios via SECURITY DEFINER.
create or replace function public.create_store_order(
  p_customer_email text,
  p_customer_name text,
  p_total_amount numeric,
  p_items jsonb
)
returns public.orders
language plpgsql
security invoker
set search_path = ''
as $$
declare
  created_order public.orders;
  item jsonb;
begin
  if p_customer_email is null or length(trim(p_customer_email)) < 5 then
    raise exception 'E-mail inválido';
  end if;

  if p_total_amount is null or p_total_amount <= 0 then
    raise exception 'Total inválido';
  end if;

  if p_items is null
     or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) < 1
     or jsonb_array_length(p_items) > 30 then
    raise exception 'Itens inválidos';
  end if;

  insert into public.orders (customer_email, customer_name, total_amount, status)
  values (
    lower(trim(p_customer_email)),
    nullif(left(trim(coalesce(p_customer_name, '')), 120), ''),
    p_total_amount,
    'pending'
  )
  returning * into created_order;

  for item in select value from jsonb_array_elements(p_items)
  loop
    insert into public.order_items (
      order_id, product_id, product_name, unit_price, quantity
    )
    values (
      created_order.id,
      (item->>'product_id')::integer,
      item->>'product_name',
      (item->>'unit_price')::numeric,
      (item->>'quantity')::integer
    );
  end loop;

  return created_order;
end;
$$;

revoke all on function public.create_store_order(text, text, numeric, jsonb) from public;
revoke all on function public.create_store_order(text, text, numeric, jsonb) from anon;
revoke all on function public.create_store_order(text, text, numeric, jsonb) from authenticated;
grant execute on function public.create_store_order(text, text, numeric, jsonb) to service_role;

-- Sem políticas públicas: o navegador não pode ler ou alterar pedidos.
