-- ============================================================
-- BabaJerseys Supabase Database & Storage Setup
-- Run this SQL in your Supabase Project -> SQL Editor
-- ============================================================

-- 1. Jerseys Table
create table if not exists public.jerseys (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  price numeric(10, 2) not null check (price >= 0),
  category text not null check (category in ('Clubs', 'National Teams', 'Retro', 'Kids')),
  description text not null default '',
  images jsonb not null default '[]'::jsonb,
  stock jsonb not null default '{"S":0,"M":0,"L":0,"XL":0,"XXL":0}'::jsonb,
  is_sold_out boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Orders Table
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  customer_name text not null,
  phone text not null,
  alt_phone text,
  region text not null,
  town_area text not null,
  landmark text not null,
  notes text,
  payment_method text not null check (payment_method in ('Pay on Delivery', 'Mobile Money')),
  items jsonb not null default '[]'::jsonb,
  total numeric(10, 2) not null check (total >= 0),
  status text not null default 'New' check (status in ('New', 'Confirmed', 'Delivered', 'Cancelled')),
  created_at timestamptz not null default now()
);

-- 3. Updated-at trigger for jerseys
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists set_jerseys_updated_at on public.jerseys;
create trigger set_jerseys_updated_at
  before update on public.jerseys
  for each row execute function public.handle_updated_at();

-- 4. Row Level Security (RLS)
alter table public.jerseys enable row level security;
alter table public.orders enable row level security;

-- Public can read jerseys
drop policy if exists "Public read jerseys" on public.jerseys;
create policy "Public read jerseys"
  on public.jerseys for select
  using (true);

-- Public can insert orders (guest checkout)
drop policy if exists "Public insert orders" on public.orders;
create policy "Public insert orders"
  on public.orders for insert
  with check (true);

--Note: Admin mutations (insert/update/delete jerseys, read/update orders)
-- are performed by the Next.js API routes using SUPABASE_SERVICE_ROLE_KEY,
-- which bypasses RLS safely on the server after verifying the admin session cookie.

-- 5. Storage Bucket for jersey photos
insert into storage.buckets (id, name, public)
values ('jersey-images', 'jersey-images', true)
on conflict (id) do nothing;

drop policy if exists "Public view jersey images" on storage.objects;
create policy "Public view jersey images"
  on storage.objects for select
  using (bucket_id = 'jersey-images');
