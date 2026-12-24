-- =====================================================================
-- Women's House - 005: Helpers for fast price filtering/sorting
-- Run this FIFTH (after 001-004). Safe to run again.
-- =====================================================================

-- The price a customer actually pays (discount price if there is one).
alter table public.products
    add column if not exists effective_price numeric(12,2)
    generated always as (coalesce(discount_price, price)) stored;

create index if not exists idx_products_effective_price on public.products(effective_price);
create index if not exists idx_products_sold_count on public.products(sold_count desc);
create index if not exists idx_products_rating on public.products(rating_avg desc);
