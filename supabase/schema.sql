-- Lily Jewelry — products schema
-- (Matches the existing table in project kaynrbkweqhxhotybtok.)

create extension if not exists "pgcrypto";

create table if not exists public.products (
  id               uuid primary key default gen_random_uuid(),
  url              text not null,
  name             text,
  sku              text unique,
  description      text,
  stock            text,
  price_usd        double precision,
  sale_usd         double precision,
  price_vnd        double precision,
  sale_vnd         double precision,
  category         text,
  images           text[],
  tags             text[],
  additional_info  jsonb,
  brand            text,
  material         text,
  on_sale          text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists products_brand_idx    on public.products (brand);
create index if not exists products_category_idx on public.products (category);
create index if not exists products_created_idx  on public.products (created_at desc);

-- keep updated_at fresh on every update
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

alter table public.products enable row level security;

-- Admin-dashboard policies. NOTE: anon write access is only acceptable for a
-- private/internal tool. For production, replace `anon` with `authenticated`
-- and put the dashboard behind Supabase Auth.
drop policy if exists "products read"   on public.products;
drop policy if exists "products write"  on public.products;
create policy "products read"  on public.products for select to anon, authenticated using (true);
create policy "products write" on public.products for all    to anon, authenticated using (true) with check (true);

-- Storage bucket + policies (bucket: product-images, public read)
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

drop policy if exists "product-images read"   on storage.objects;
drop policy if exists "product-images write"  on storage.objects;
drop policy if exists "product-images update" on storage.objects;
drop policy if exists "product-images delete" on storage.objects;
create policy "product-images read"   on storage.objects for select to anon, authenticated using (bucket_id = 'product-images');
create policy "product-images write"  on storage.objects for insert to anon, authenticated with check (bucket_id = 'product-images');
create policy "product-images update" on storage.objects for update to anon, authenticated using (bucket_id = 'product-images');
create policy "product-images delete" on storage.objects for delete to anon, authenticated using (bucket_id = 'product-images');
