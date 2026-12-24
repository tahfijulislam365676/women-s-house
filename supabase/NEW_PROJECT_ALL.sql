-- ===== 001_schema.sql =====
-- =====================================================================
-- Women's House - 001: Tables (structure only)
-- Run this FIRST in Supabase -> SQL Editor. Safe to run again.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- Enumerated types ----------
do $$ begin create type public.user_role as enum ('customer', 'super_admin'); exception when duplicate_object then null; end $$;
do $$ begin create type public.product_status as enum ('draft', 'active', 'archived'); exception when duplicate_object then null; end $$;
do $$ begin create type public.order_status as enum ('pending','confirmed','processing','shipped','delivered','cancelled','returned','refunded'); exception when duplicate_object then null; end $$;
do $$ begin create type public.payment_status as enum ('pending','paid','failed','cancelled','refunded'); exception when duplicate_object then null; end $$;
do $$ begin create type public.payment_method as enum ('cod','bkash','nagad','online_gateway'); exception when duplicate_object then null; end $$;
do $$ begin create type public.discount_type as enum ('percentage','fixed'); exception when duplicate_object then null; end $$;
do $$ begin create type public.review_status as enum ('pending','approved','rejected'); exception when duplicate_object then null; end $$;
do $$ begin create type public.inventory_reason as enum ('initial','purchase','sale','cancel_restock','return_restock','manual_adjustment','damage','correction'); exception when duplicate_object then null; end $$;

-- ---------- Profiles (one row per login user) ----------
create table if not exists public.profiles (
    id uuid primary key references auth.users(id) on delete cascade,
    full_name text,
    email text,
    phone text,
    role public.user_role not null default 'customer',
    is_active boolean not null default true,
    preferred_locale text not null default 'bn' check (preferred_locale in ('bn','en')),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

-- ---------- Categories (parent_id makes a subcategory) ----------
create table if not exists public.categories (
    id uuid primary key default gen_random_uuid(),
    parent_id uuid references public.categories(id) on delete restrict,
    slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    image_url text,
    sort_order int not null default 0,
    is_active boolean not null default true,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
create index if not exists idx_categories_parent on public.categories(parent_id);

create table if not exists public.category_translations (
    category_id uuid not null references public.categories(id) on delete cascade,
    locale text not null check (locale in ('bn','en')),
    name text not null,
    description text,
    primary key (category_id, locale)
);

-- ---------- Products ----------
create table if not exists public.products (
    id uuid primary key default gen_random_uuid(),
    sku text not null unique,
    slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    category_id uuid references public.categories(id) on delete set null,
    subcategory_id uuid references public.categories(id) on delete set null,
    price numeric(12,2) not null check (price >= 0),
    discount_price numeric(12,2) check (discount_price is null or (discount_price >= 0 and discount_price < price)),
    status public.product_status not null default 'draft',
    is_new_arrival boolean not null default false,
    is_featured boolean not null default false,
    is_on_sale boolean not null default false,
    rating_avg numeric(3,2) not null default 0 check (rating_avg between 0 and 5),
    review_count int not null default 0 check (review_count >= 0),
    sold_count int not null default 0 check (sold_count >= 0),
    view_count int not null default 0 check (view_count >= 0),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
create index if not exists idx_products_status on public.products(status);
create index if not exists idx_products_category on public.products(category_id);
create index if not exists idx_products_subcategory on public.products(subcategory_id);
create index if not exists idx_products_created on public.products(created_at desc);

create table if not exists public.product_translations (
    product_id uuid not null references public.products(id) on delete cascade,
    locale text not null check (locale in ('bn','en')),
    name text not null,
    title text,
    description text,
    seo_title text,
    seo_description text,
    primary key (product_id, locale)
);

-- Every product has at least one variant (a product with no size/color gets one default variant).
create table if not exists public.product_variants (
    id uuid primary key default gen_random_uuid(),
    product_id uuid not null references public.products(id) on delete cascade,
    sku text not null unique,
    options jsonb not null default '{}'::jsonb,       -- e.g. {"size":"M","color":"Black"}
    price numeric(12,2) check (price is null or price >= 0),
    discount_price numeric(12,2) check (discount_price is null or discount_price >= 0),
    stock_quantity int not null default 0 check (stock_quantity >= 0),
    low_stock_threshold int not null default 5 check (low_stock_threshold >= 0),
    is_active boolean not null default true,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
create index if not exists idx_variants_product on public.product_variants(product_id);

create table if not exists public.product_images (
    id uuid primary key default gen_random_uuid(),
    product_id uuid not null references public.products(id) on delete cascade,
    variant_id uuid references public.product_variants(id) on delete set null,
    url text not null,
    alt_text text,
    sort_order int not null default 0,
    is_primary boolean not null default false,
    created_at timestamptz not null default now()
);
create index if not exists idx_images_product on public.product_images(product_id);

-- ---------- Customers: addresses, wishlist, cart ----------
create table if not exists public.addresses (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references public.profiles(id) on delete cascade,
    label text,
    recipient_name text not null,
    phone text not null,
    district text not null,
    area text,
    address_line text not null,
    is_default boolean not null default false,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
create index if not exists idx_addresses_user on public.addresses(user_id);

create table if not exists public.wishlists (
    user_id uuid not null references public.profiles(id) on delete cascade,
    product_id uuid not null references public.products(id) on delete cascade,
    created_at timestamptz not null default now(),
    primary key (user_id, product_id)
);

-- A cart belongs to a logged-in user OR to a guest (guest_token kept in a cookie).
create table if not exists public.carts (
    id uuid primary key default gen_random_uuid(),
    user_id uuid unique references public.profiles(id) on delete cascade,
    guest_token text unique,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    check (user_id is not null or guest_token is not null)
);

create table if not exists public.cart_items (
    id uuid primary key default gen_random_uuid(),
    cart_id uuid not null references public.carts(id) on delete cascade,
    variant_id uuid not null references public.product_variants(id) on delete cascade,
    quantity int not null check (quantity > 0 and quantity <= 100),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    unique (cart_id, variant_id)
);

-- ---------- Coupons ----------
create table if not exists public.coupons (
    id uuid primary key default gen_random_uuid(),
    code text not null unique check (code = upper(code)),
    discount_type public.discount_type not null,
    discount_value numeric(12,2) not null check (discount_value > 0),
    min_purchase numeric(12,2) not null default 0 check (min_purchase >= 0),
    max_discount numeric(12,2) check (max_discount is null or max_discount > 0),
    starts_at timestamptz,
    expires_at timestamptz,
    usage_limit int check (usage_limit is null or usage_limit > 0),
    per_customer_limit int check (per_customer_limit is null or per_customer_limit > 0),
    used_count int not null default 0 check (used_count >= 0),
    is_active boolean not null default true,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    check (discount_type <> 'percentage' or discount_value <= 100)
);
create table if not exists public.coupon_categories (
    coupon_id uuid not null references public.coupons(id) on delete cascade,
    category_id uuid not null references public.categories(id) on delete cascade,
    primary key (coupon_id, category_id)
);
create table if not exists public.coupon_products (
    coupon_id uuid not null references public.coupons(id) on delete cascade,
    product_id uuid not null references public.products(id) on delete cascade,
    primary key (coupon_id, product_id)
);

-- ---------- Orders ----------
create sequence if not exists public.order_number_seq start 1001;

create table if not exists public.orders (
    id uuid primary key default gen_random_uuid(),
    order_number text not null unique default ('WH-' || lpad(nextval('public.order_number_seq')::text, 6, '0')),
    user_id uuid references public.profiles(id) on delete set null,   -- null = guest order
    idempotency_key text not null unique,                              -- stops duplicate submissions
    customer_name text not null,
    phone text not null,
    email text,
    district text not null,
    area text,
    address_line text not null,
    delivery_note text,
    status public.order_status not null default 'pending',
    payment_method public.payment_method not null,
    payment_status public.payment_status not null default 'pending',
    subtotal numeric(12,2) not null check (subtotal >= 0),             -- before any discount
    item_discount_total numeric(12,2) not null default 0 check (item_discount_total >= 0),
    coupon_code text,
    coupon_discount numeric(12,2) not null default 0 check (coupon_discount >= 0),
    delivery_charge numeric(12,2) not null default 0 check (delivery_charge >= 0),
    grand_total numeric(12,2) not null check (grand_total >= 0),
    courier_name text,
    tracking_id text,
    delivery_notes text,
    delivered_at timestamptz,
    cancelled_at timestamptz,
    placed_at timestamptz not null default now(),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
create index if not exists idx_orders_user on public.orders(user_id);
create index if not exists idx_orders_status on public.orders(status);
create index if not exists idx_orders_placed on public.orders(placed_at desc);
create index if not exists idx_orders_phone on public.orders(phone);

-- Snapshot of what the customer bought (stays correct even if the product changes later).
create table if not exists public.order_items (
    id uuid primary key default gen_random_uuid(),
    order_id uuid not null references public.orders(id) on delete cascade,
    product_id uuid references public.products(id) on delete set null,
    variant_id uuid references public.product_variants(id) on delete set null,
    product_name_bn text,
    product_name_en text,
    sku text not null,
    variant_options jsonb not null default '{}'::jsonb,
    image_url text,
    unit_price numeric(12,2) not null check (unit_price >= 0),        -- regular price
    final_unit_price numeric(12,2) not null check (final_unit_price >= 0), -- price paid
    quantity int not null check (quantity > 0),
    line_total numeric(12,2) not null check (line_total >= 0),
    created_at timestamptz not null default now()
);
create index if not exists idx_order_items_order on public.order_items(order_id);
create index if not exists idx_order_items_product on public.order_items(product_id);

create table if not exists public.order_status_history (
    id uuid primary key default gen_random_uuid(),
    order_id uuid not null references public.orders(id) on delete cascade,
    from_status public.order_status,
    to_status public.order_status not null,
    note text,
    changed_by uuid references public.profiles(id) on delete set null,
    created_at timestamptz not null default now()
);
create index if not exists idx_status_history_order on public.order_status_history(order_id);

create table if not exists public.coupon_redemptions (
    id uuid primary key default gen_random_uuid(),
    coupon_id uuid not null references public.coupons(id) on delete restrict,
    user_id uuid references public.profiles(id) on delete set null,
    order_id uuid not null references public.orders(id) on delete cascade,
    discount_amount numeric(12,2) not null check (discount_amount >= 0),
    created_at timestamptz not null default now(),
    unique (order_id)
);
create index if not exists idx_redemptions_coupon_user on public.coupon_redemptions(coupon_id, user_id);

-- ---------- Payments ----------
create table if not exists public.payments (
    id uuid primary key default gen_random_uuid(),
    order_id uuid not null references public.orders(id) on delete cascade,
    method public.payment_method not null,
    provider text not null,
    status public.payment_status not null default 'pending',
    amount numeric(12,2) not null check (amount >= 0),
    transaction_id text,                 -- trx id given by bKash / Nagad
    provider_reference text,
    verified_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
create unique index if not exists uq_payments_provider_trx
    on public.payments(provider, transaction_id) where transaction_id is not null;
create index if not exists idx_payments_order on public.payments(order_id);

create table if not exists public.payment_events (
    id uuid primary key default gen_random_uuid(),
    payment_id uuid not null references public.payments(id) on delete cascade,
    status public.payment_status not null,
    note text,
    raw_payload jsonb,
    created_at timestamptz not null default now()
);

-- ---------- Reviews ----------
create table if not exists public.reviews (
    id uuid primary key default gen_random_uuid(),
    product_id uuid not null references public.products(id) on delete cascade,
    user_id uuid not null references public.profiles(id) on delete cascade,
    rating int not null check (rating between 1 and 5),
    comment text check (comment is null or length(comment) <= 2000),
    status public.review_status not null default 'pending',
    is_verified_purchase boolean not null default false,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    unique (product_id, user_id)
);
create index if not exists idx_reviews_product_status on public.reviews(product_id, status);

-- ---------- Homepage content ----------
create table if not exists public.banners (
    id uuid primary key default gen_random_uuid(),
    placement text not null default 'hero' check (placement in ('hero','promo')),
    image_url text not null,
    mobile_image_url text,
    link_url text check (link_url is null or link_url ~ '^(/|https://)'),
    sort_order int not null default 0,
    is_active boolean not null default true,
    starts_at timestamptz,
    ends_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
create table if not exists public.banner_translations (
    banner_id uuid not null references public.banners(id) on delete cascade,
    locale text not null check (locale in ('bn','en')),
    heading text,
    description text,
    button_text text,
    primary key (banner_id, locale)
);

create table if not exists public.homepage_sections (
    id uuid primary key default gen_random_uuid(),
    section_key text not null unique,     -- e.g. new_arrivals, featured, best_sellers
    section_type text not null check (section_type in ('new_arrivals','featured','best_sellers','special_offers','discounted','category','promo_banner','custom_products')),
    category_id uuid references public.categories(id) on delete set null,
    max_items int not null default 8 check (max_items between 1 and 24),
    sort_order int not null default 0,
    is_visible boolean not null default true,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
create table if not exists public.homepage_section_translations (
    section_id uuid not null references public.homepage_sections(id) on delete cascade,
    locale text not null check (locale in ('bn','en')),
    title text not null,
    subtitle text,
    primary key (section_id, locale)
);
create table if not exists public.homepage_section_products (
    section_id uuid not null references public.homepage_sections(id) on delete cascade,
    product_id uuid not null references public.products(id) on delete cascade,
    sort_order int not null default 0,
    primary key (section_id, product_id)
);

-- ---------- Site settings, delivery, newsletter ----------
create table if not exists public.site_settings (
    key text primary key check (key ~ '^[a-z0-9_]+$'),
    value jsonb not null,
    is_public boolean not null default false,   -- true = visitors may read it (name, logo, ...)
    updated_at timestamptz not null default now()
);

create table if not exists public.delivery_zones (
    id uuid primary key default gen_random_uuid(),
    name_bn text not null,
    name_en text not null,
    districts text[] not null default '{}',
    charge numeric(12,2) not null check (charge >= 0),
    is_active boolean not null default true,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists public.newsletter_subscribers (
    id uuid primary key default gen_random_uuid(),
    email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
    is_active boolean not null default true,
    subscribed_at timestamptz not null default now(),
    unsubscribed_at timestamptz
);
create unique index if not exists uq_newsletter_email on public.newsletter_subscribers(lower(email));

-- ---------- Inventory history and admin audit ----------
create table if not exists public.inventory_transactions (
    id uuid primary key default gen_random_uuid(),
    variant_id uuid not null references public.product_variants(id) on delete cascade,
    change_quantity int not null,
    quantity_after int not null check (quantity_after >= 0),
    reason public.inventory_reason not null,
    order_id uuid references public.orders(id) on delete set null,
    note text,
    created_by uuid references public.profiles(id) on delete set null,
    created_at timestamptz not null default now()
);
create index if not exists idx_inventory_variant on public.inventory_transactions(variant_id, created_at desc);

create table if not exists public.admin_audit_logs (
    id uuid primary key default gen_random_uuid(),
    admin_id uuid references public.profiles(id) on delete set null,
    action text not null,
    entity_type text,
    entity_id text,
    details jsonb,
    created_at timestamptz not null default now()
);
create index if not exists idx_audit_created on public.admin_audit_logs(created_at desc);

-- ---------- Automatic updated_at ----------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
    new.updated_at := now();
    return new;
end $$;

do $$
declare t text;
begin
    for t in select unnest(array[
        'profiles','categories','products','product_variants','addresses','carts','cart_items',
        'coupons','orders','payments','reviews','banners','homepage_sections','site_settings',
        'delivery_zones'
    ]) loop
        execute format('drop trigger if exists trg_set_updated_at on public.%I', t);
        execute format('create trigger trg_set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
    end loop;
end $$;


-- ===== 002_security_and_logic.sql =====
-- =====================================================================
-- Women's House - 002: Security (RLS), roles and order/stock logic
-- Run this SECOND (after 001). Safe to run again.
-- =====================================================================

-- ---------- Who is an admin? ----------
create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public as $$
    select exists (
        select 1 from public.profiles
        where id = auth.uid() and role = 'super_admin' and is_active
    );
$$;

-- ---------- Create a profile automatically when someone registers ----------
-- NOTE: role is NEVER read from user input. Everyone starts as 'customer'.
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
    insert into public.profiles (id, email, full_name, phone)
    values (
        new.id,
        new.email,
        nullif(trim(coalesce(new.raw_user_meta_data->>'full_name', '')), ''),
        nullif(trim(coalesce(new.raw_user_meta_data->>'phone', '')), '')
    )
    on conflict (id) do nothing;
    return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
    after insert on auth.users
    for each row execute function public.handle_new_user();

-- ---------- Nobody can make themselves admin ----------
-- Role changes are only possible from the Supabase SQL Editor / service key
-- (where auth.uid() is null), never from the website with a user login.
create or replace function public.protect_profile_privileges()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
    if new.role is distinct from old.role and auth.uid() is not null then
        raise exception 'Role can only be changed from the Supabase dashboard';
    end if;
    if new.is_active is distinct from old.is_active
       and auth.uid() is not null and not public.is_admin() then
        raise exception 'Not allowed to change account status';
    end if;
    return new;
end $$;

drop trigger if exists trg_protect_profile on public.profiles;
create trigger trg_protect_profile
    before update on public.profiles
    for each row execute function public.protect_profile_privileges();

-- ---------- Orders: money columns and status cannot be edited directly ----------
-- Status changes go through admin_update_order_status(); totals never change.
create or replace function public.guard_order_update()
returns trigger
language plpgsql as $$
begin
    if coalesce(current_setting('app.order_rpc', true), '') = '1' then
        return new;
    end if;
    if new.status is distinct from old.status
       or new.subtotal is distinct from old.subtotal
       or new.item_discount_total is distinct from old.item_discount_total
       or new.coupon_code is distinct from old.coupon_code
       or new.coupon_discount is distinct from old.coupon_discount
       or new.delivery_charge is distinct from old.delivery_charge
       or new.grand_total is distinct from old.grand_total
       or new.user_id is distinct from old.user_id
       or new.order_number is distinct from old.order_number then
        raise exception 'Order status and totals can only be changed through the official functions';
    end if;
    return new;
end $$;

drop trigger if exists trg_guard_order on public.orders;
create trigger trg_guard_order
    before update on public.orders
    for each row execute function public.guard_order_update();

-- ---------- Finished orders are permanent records ----------
-- Orders cannot be deleted; order lines and the status history cannot be rewritten.
create or replace function public.prevent_order_delete()
returns trigger language plpgsql as $$
begin
    raise exception 'Orders and their history cannot be deleted. Cancel the order instead.';
end $$;

drop trigger if exists trg_no_delete_orders on public.orders;
create trigger trg_no_delete_orders before delete on public.orders
    for each row execute function public.prevent_order_delete();
drop trigger if exists trg_no_delete_order_items on public.order_items;
create trigger trg_no_delete_order_items before delete on public.order_items
    for each row execute function public.prevent_order_delete();
drop trigger if exists trg_no_delete_status_history on public.order_status_history;
create trigger trg_no_delete_status_history before delete on public.order_status_history
    for each row execute function public.prevent_order_delete();

create or replace function public.guard_order_items_update()
returns trigger language plpgsql as $$
begin
    -- product_id / variant_id may become NULL when a product is deleted; nothing else may change.
    if new.order_id is distinct from old.order_id
       or new.sku is distinct from old.sku
       or new.unit_price is distinct from old.unit_price
       or new.final_unit_price is distinct from old.final_unit_price
       or new.quantity is distinct from old.quantity
       or new.line_total is distinct from old.line_total then
        raise exception 'Order lines cannot be changed after the order is placed';
    end if;
    return new;
end $$;
drop trigger if exists trg_guard_order_items on public.order_items;
create trigger trg_guard_order_items before update on public.order_items
    for each row execute function public.guard_order_items_update();

create or replace function public.guard_status_history_update()
returns trigger language plpgsql as $$
begin
    -- only "changed_by" may become NULL (when a user account is removed)
    if new.order_id is distinct from old.order_id
       or new.to_status is distinct from old.to_status
       or new.from_status is distinct from old.from_status
       or new.note is distinct from old.note then
        raise exception 'Order history cannot be changed';
    end if;
    return new;
end $$;
drop trigger if exists trg_guard_status_history on public.order_status_history;
create trigger trg_guard_status_history before update on public.order_status_history
    for each row execute function public.guard_status_history_update();

-- ---------- Product rating is recalculated from approved reviews ----------
create or replace function public.refresh_product_rating()
returns trigger
language plpgsql security definer set search_path = public as $$
declare v_product uuid;
begin
    if tg_op = 'DELETE' then
        v_product := old.product_id;
    else
        v_product := new.product_id;
    end if;
    update public.products p set
        rating_avg = coalesce((select round(avg(rating)::numeric, 2) from public.reviews
                               where product_id = v_product and status = 'approved'), 0),
        review_count = (select count(*) from public.reviews
                        where product_id = v_product and status = 'approved')
    where p.id = v_product;
    return null;
end $$;

drop trigger if exists trg_refresh_rating on public.reviews;
create trigger trg_refresh_rating
    after insert or update or delete on public.reviews
    for each row execute function public.refresh_product_rating();

-- ---------- Audit helper ----------
create or replace function public.log_admin_action(p_action text, p_entity_type text, p_entity_id text, p_details jsonb)
returns void
language sql security definer set search_path = public as $$
    insert into public.admin_audit_logs(admin_id, action, entity_type, entity_id, details)
    values (auth.uid(), p_action, p_entity_type, p_entity_id, p_details);
$$;
revoke all on function public.log_admin_action(text, text, text, jsonb) from public, anon, authenticated;

-- =====================================================================
-- CREATE ORDER (server only). Prices, stock and coupon are all checked
-- here in the database, in ONE transaction, so overselling is impossible.
-- p_items example: [{"variant_id":"<uuid>","quantity":2}]
-- =====================================================================
create or replace function public.create_order(
    p_user_id uuid,
    p_idempotency_key text,
    p_customer_name text,
    p_phone text,
    p_email text,
    p_district text,
    p_area text,
    p_address_line text,
    p_delivery_note text,
    p_payment_method public.payment_method,
    p_coupon_code text,
    p_items jsonb
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
    v_order_id uuid;
    v_line record;
    v_v record;
    v_coupon public.coupons%rowtype;
    v_subtotal numeric(12,2) := 0;
    v_item_discount numeric(12,2) := 0;
    v_after_items numeric(12,2);
    v_eligible numeric(12,2);
    v_coupon_discount numeric(12,2) := 0;
    v_delivery numeric(12,2);
    v_min_order numeric(12,2);
    v_grand numeric(12,2);
    v_base numeric(12,2);
    v_final numeric(12,2);
    v_name_bn text;
    v_name_en text;
    v_img text;
    v_new_stock int;
    v_uses int;
    v_payment_id uuid;
begin
    perform set_config('app.order_rpc', '1', true);

    if p_idempotency_key is null or length(p_idempotency_key) < 8 then
        raise exception 'INVALID_IDEMPOTENCY_KEY';
    end if;

    -- Same key again = same order (double click / retry safe)
    perform pg_advisory_xact_lock(hashtext(p_idempotency_key));
    select id into v_order_id from public.orders where idempotency_key = p_idempotency_key;
    if found then
        return v_order_id;
    end if;

    if coalesce(trim(p_customer_name), '') = '' or coalesce(trim(p_phone), '') = ''
       or coalesce(trim(p_district), '') = '' or coalesce(trim(p_address_line), '') = '' then
        raise exception 'MISSING_DELIVERY_INFO';
    end if;
    if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
        raise exception 'EMPTY_CART';
    end if;

    insert into public.orders (
        user_id, idempotency_key, customer_name, phone, email, district, area,
        address_line, delivery_note, payment_method, subtotal, grand_total
    ) values (
        p_user_id, p_idempotency_key, trim(p_customer_name), trim(p_phone), nullif(trim(p_email), ''),
        trim(p_district), nullif(trim(p_area), ''), trim(p_address_line), nullif(trim(p_delivery_note), ''),
        p_payment_method, 0, 0
    ) returning id into v_order_id;

    -- Lines are processed in variant-id order so two orders never deadlock.
    for v_line in
        select x.variant_id, sum(x.quantity)::int as quantity
        from jsonb_to_recordset(p_items) as x(variant_id uuid, quantity int)
        group by x.variant_id
        order by x.variant_id
    loop
        if v_line.quantity is null or v_line.quantity <= 0 or v_line.quantity > 100 then
            raise exception 'INVALID_QUANTITY';
        end if;

        select pv.id, pv.product_id, pv.sku, pv.options, pv.price as v_price,
               pv.discount_price as v_discount, pv.stock_quantity, pv.is_active,
               p.price as p_price, p.discount_price as p_discount, p.status as p_status
          into v_v
          from public.product_variants pv
          join public.products p on p.id = pv.product_id
         where pv.id = v_line.variant_id
           for update of pv;

        if not found then
            raise exception 'VARIANT_NOT_FOUND' using detail = v_line.variant_id::text;
        end if;
        if not v_v.is_active or v_v.p_status <> 'active' then
            raise exception 'PRODUCT_UNAVAILABLE' using detail = v_line.variant_id::text;
        end if;
        if v_v.stock_quantity < v_line.quantity then
            raise exception 'OUT_OF_STOCK' using detail = v_line.variant_id::text;
        end if;

        -- Price is decided here, never by the browser.
        v_base := coalesce(v_v.v_price, v_v.p_price);
        if v_v.v_price is not null then
            v_final := coalesce(v_v.v_discount, v_v.v_price);
        else
            v_final := coalesce(v_v.v_discount, v_v.p_discount, v_v.p_price);
        end if;

        select name into v_name_bn from public.product_translations where product_id = v_v.product_id and locale = 'bn';
        select name into v_name_en from public.product_translations where product_id = v_v.product_id and locale = 'en';

        select url into v_img
          from public.product_images
         where product_id = v_v.product_id and (variant_id = v_v.id or variant_id is null)
         order by (variant_id = v_v.id) desc nulls last, is_primary desc, sort_order
         limit 1;

        insert into public.order_items (
            order_id, product_id, variant_id, product_name_bn, product_name_en, sku,
            variant_options, image_url, unit_price, final_unit_price, quantity, line_total
        ) values (
            v_order_id, v_v.product_id, v_v.id, coalesce(v_name_bn, v_name_en), coalesce(v_name_en, v_name_bn),
            v_v.sku, v_v.options, v_img, v_base, v_final, v_line.quantity, v_final * v_line.quantity
        );

        update public.product_variants
           set stock_quantity = stock_quantity - v_line.quantity
         where id = v_v.id
        returning stock_quantity into v_new_stock;

        insert into public.inventory_transactions (variant_id, change_quantity, quantity_after, reason, order_id)
        values (v_v.id, -v_line.quantity, v_new_stock, 'sale', v_order_id);

        v_subtotal := v_subtotal + v_base * v_line.quantity;
        v_item_discount := v_item_discount + (v_base - v_final) * v_line.quantity;
    end loop;

    v_after_items := v_subtotal - v_item_discount;

    -- Minimum order amount (Admin -> Settings)
    select (value #>> '{}')::numeric into v_min_order from public.site_settings where key = 'min_order_amount';
    if coalesce(v_min_order, 0) > v_after_items then
        raise exception 'BELOW_MIN_ORDER' using detail = v_min_order::text;
    end if;

    -- Coupon
    if p_coupon_code is not null and trim(p_coupon_code) <> '' then
        select * into v_coupon from public.coupons where code = upper(trim(p_coupon_code)) for update;
        if not found or not v_coupon.is_active
           or (v_coupon.starts_at is not null and v_coupon.starts_at > now())
           or (v_coupon.expires_at is not null and v_coupon.expires_at < now()) then
            raise exception 'COUPON_INVALID';
        end if;
        if v_coupon.usage_limit is not null and v_coupon.used_count >= v_coupon.usage_limit then
            raise exception 'COUPON_LIMIT_REACHED';
        end if;
        if v_coupon.per_customer_limit is not null then
            if p_user_id is null then
                raise exception 'COUPON_LOGIN_REQUIRED';
            end if;
            select count(*) into v_uses from public.coupon_redemptions
             where coupon_id = v_coupon.id and user_id = p_user_id;
            if v_uses >= v_coupon.per_customer_limit then
                raise exception 'COUPON_LIMIT_REACHED';
            end if;
        end if;
        if v_after_items < v_coupon.min_purchase then
            raise exception 'COUPON_MIN_PURCHASE' using detail = v_coupon.min_purchase::text;
        end if;

        if exists (select 1 from public.coupon_categories where coupon_id = v_coupon.id)
           or exists (select 1 from public.coupon_products where coupon_id = v_coupon.id) then
            select coalesce(sum(oi.line_total), 0) into v_eligible
              from public.order_items oi
              join public.products p on p.id = oi.product_id
             where oi.order_id = v_order_id
               and (
                    p.id in (select product_id from public.coupon_products where coupon_id = v_coupon.id)
                 or p.category_id in (select category_id from public.coupon_categories where coupon_id = v_coupon.id)
                 or p.subcategory_id in (select category_id from public.coupon_categories where coupon_id = v_coupon.id)
               );
        else
            v_eligible := v_after_items;
        end if;
        if v_eligible <= 0 then
            raise exception 'COUPON_NOT_APPLICABLE';
        end if;

        if v_coupon.discount_type = 'percentage' then
            v_coupon_discount := round(v_eligible * v_coupon.discount_value / 100, 2);
        else
            v_coupon_discount := v_coupon.discount_value;
        end if;
        if v_coupon.max_discount is not null then
            v_coupon_discount := least(v_coupon_discount, v_coupon.max_discount);
        end if;
        v_coupon_discount := least(v_coupon_discount, v_eligible);
    end if;

    -- Delivery charge: delivery zone for the district, else the default setting
    select dz.charge into v_delivery
      from public.delivery_zones dz
     where dz.is_active
       and exists (select 1 from unnest(dz.districts) d where lower(d) = lower(trim(p_district)))
     order by dz.charge
     limit 1;
    if v_delivery is null then
        select (value #>> '{}')::numeric into v_delivery from public.site_settings where key = 'default_delivery_charge';
    end if;
    v_delivery := coalesce(v_delivery, 0);

    v_grand := v_after_items - v_coupon_discount + v_delivery;

    update public.orders set
        subtotal = v_subtotal,
        item_discount_total = v_item_discount,
        coupon_code = case when v_coupon.id is not null then v_coupon.code end,
        coupon_discount = v_coupon_discount,
        delivery_charge = v_delivery,
        grand_total = v_grand
    where id = v_order_id;

    if v_coupon.id is not null then
        insert into public.coupon_redemptions (coupon_id, user_id, order_id, discount_amount)
        values (v_coupon.id, p_user_id, v_order_id, v_coupon_discount);
        update public.coupons set used_count = used_count + 1 where id = v_coupon.id;
    end if;

    insert into public.order_status_history (order_id, from_status, to_status, note, changed_by)
    values (v_order_id, null, 'pending', 'Order placed', p_user_id);

    insert into public.payments (order_id, method, provider, status, amount)
    values (v_order_id, p_payment_method, p_payment_method::text, 'pending', v_grand)
    returning id into v_payment_id;
    insert into public.payment_events (payment_id, status, note)
    values (v_payment_id, 'pending', 'Payment created');

    return v_order_id;
end $$;

revoke all on function public.create_order(uuid,text,text,text,text,text,text,text,text,public.payment_method,text,jsonb) from public, anon, authenticated;
grant execute on function public.create_order(uuid,text,text,text,text,text,text,text,text,public.payment_method,text,jsonb) to service_role;

-- =====================================================================
-- Change order status (restocks on cancel/return, keeps history)
-- =====================================================================
create or replace function public._apply_order_status(p_order_id uuid, p_new public.order_status, p_note text, p_actor uuid)
returns void
language plpgsql security definer set search_path = public as $$
declare
    v_old public.order_status;
    v_method public.payment_method;
    v_item record;
    v_new_stock int;
begin
    perform set_config('app.order_rpc', '1', true);

    select status, payment_method into v_old, v_method from public.orders where id = p_order_id for update;
    if not found then
        raise exception 'ORDER_NOT_FOUND';
    end if;
    if v_old = p_new then
        return;
    end if;
    if v_old in ('cancelled', 'refunded') then
        raise exception 'ORDER_FINAL';
    end if;
    if v_old = 'delivered' and p_new not in ('returned', 'refunded') then
        raise exception 'ORDER_ALREADY_DELIVERED';
    end if;

    if p_new in ('cancelled', 'returned') and v_old not in ('cancelled', 'returned') then
        for v_item in
            select variant_id, quantity from public.order_items
             where order_id = p_order_id and variant_id is not null
             order by variant_id
        loop
            update public.product_variants
               set stock_quantity = stock_quantity + v_item.quantity
             where id = v_item.variant_id
            returning stock_quantity into v_new_stock;

            if v_new_stock is not null then
                insert into public.inventory_transactions (variant_id, change_quantity, quantity_after, reason, order_id, created_by)
                values (v_item.variant_id, v_item.quantity, v_new_stock,
                        case when p_new = 'cancelled' then 'cancel_restock'::public.inventory_reason
                             else 'return_restock'::public.inventory_reason end,
                        p_order_id, p_actor);
            end if;
        end loop;
    end if;

    update public.orders set
        status = p_new,
        delivered_at = case when p_new = 'delivered' then now() else delivered_at end,
        cancelled_at = case when p_new = 'cancelled' then now() else cancelled_at end,
        payment_status = case
            when p_new = 'delivered' and v_method = 'cod' and payment_status = 'pending' then 'paid'::public.payment_status
            when p_new = 'cancelled' and payment_status = 'pending' then 'cancelled'::public.payment_status
            when p_new = 'refunded' then 'refunded'::public.payment_status
            else payment_status end
    where id = p_order_id;

    if p_new = 'delivered' and v_method = 'cod' then
        update public.payments set status = 'paid', verified_at = now()
         where order_id = p_order_id and method = 'cod' and status = 'pending';
    end if;

    if p_new = 'delivered' and v_old <> 'delivered' then
        update public.products p set sold_count = p.sold_count + s.qty
          from (select product_id, sum(quantity)::int as qty from public.order_items
                 where order_id = p_order_id and product_id is not null group by product_id) s
         where p.id = s.product_id;
    end if;

    insert into public.order_status_history (order_id, from_status, to_status, note, changed_by)
    values (p_order_id, v_old, p_new, p_note, p_actor);
end $$;
revoke all on function public._apply_order_status(uuid, public.order_status, text, uuid) from public, anon, authenticated;

create or replace function public.admin_update_order_status(p_order_id uuid, p_new public.order_status, p_note text default null)
returns void
language plpgsql security definer set search_path = public as $$
begin
    if not public.is_admin() then
        raise exception 'FORBIDDEN';
    end if;
    perform public._apply_order_status(p_order_id, p_new, p_note, auth.uid());
    perform public.log_admin_action('order_status_changed', 'order', p_order_id::text,
        jsonb_build_object('new_status', p_new, 'note', p_note));
end $$;
revoke all on function public.admin_update_order_status(uuid, public.order_status, text) from public, anon;
grant execute on function public.admin_update_order_status(uuid, public.order_status, text) to authenticated;

-- Customer may cancel their own order while it is pending or confirmed
create or replace function public.cancel_my_order(p_order_id uuid, p_note text default null)
returns void
language plpgsql security definer set search_path = public as $$
declare v_status public.order_status;
begin
    if auth.uid() is null then
        raise exception 'FORBIDDEN';
    end if;
    select status into v_status from public.orders where id = p_order_id and user_id = auth.uid();
    if not found then
        raise exception 'ORDER_NOT_FOUND';
    end if;
    if v_status not in ('pending', 'confirmed') then
        raise exception 'CANCEL_NOT_ALLOWED';
    end if;
    perform public._apply_order_status(p_order_id, 'cancelled', coalesce(p_note, 'Cancelled by customer'), auth.uid());
end $$;
revoke all on function public.cancel_my_order(uuid, text) from public, anon;
grant execute on function public.cancel_my_order(uuid, text) to authenticated;

-- =====================================================================
-- Manual stock adjustment (admin)
-- =====================================================================
create or replace function public.admin_adjust_stock(
    p_variant_id uuid, p_change int, p_reason public.inventory_reason, p_note text default null
) returns int
language plpgsql security definer set search_path = public as $$
declare v_new int;
begin
    if not public.is_admin() then
        raise exception 'FORBIDDEN';
    end if;
    if p_change = 0 then
        raise exception 'NO_CHANGE';
    end if;
    update public.product_variants
       set stock_quantity = stock_quantity + p_change
     where id = p_variant_id
    returning stock_quantity into v_new;
    if not found then
        raise exception 'VARIANT_NOT_FOUND';
    end if;
    insert into public.inventory_transactions (variant_id, change_quantity, quantity_after, reason, note, created_by)
    values (p_variant_id, p_change, v_new, p_reason, p_note, auth.uid());
    perform public.log_admin_action('stock_adjusted', 'variant', p_variant_id::text,
        jsonb_build_object('change', p_change, 'reason', p_reason, 'note', p_note));
    return v_new;
end $$;
revoke all on function public.admin_adjust_stock(uuid, int, public.inventory_reason, text) from public, anon;
grant execute on function public.admin_adjust_stock(uuid, int, public.inventory_reason, text) to authenticated;

-- =====================================================================
-- Guest / customer order tracking by order number + phone (server only)
-- =====================================================================
create or replace function public.track_order(p_order_number text, p_phone text)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_order public.orders%rowtype;
begin
    select * into v_order from public.orders
     where order_number = upper(trim(p_order_number)) and phone = trim(p_phone);
    if not found then
        return null;
    end if;
    return jsonb_build_object(
        'order_number', v_order.order_number,
        'status', v_order.status,
        'payment_status', v_order.payment_status,
        'payment_method', v_order.payment_method,
        'grand_total', v_order.grand_total,
        'courier_name', v_order.courier_name,
        'tracking_id', v_order.tracking_id,
        'placed_at', v_order.placed_at,
        'items', (select coalesce(jsonb_agg(jsonb_build_object(
                    'name_bn', product_name_bn, 'name_en', product_name_en,
                    'options', variant_options, 'quantity', quantity,
                    'line_total', line_total, 'image_url', image_url)), '[]'::jsonb)
                  from public.order_items where order_id = v_order.id),
        'history', (select coalesce(jsonb_agg(jsonb_build_object(
                    'status', to_status, 'at', created_at) order by created_at), '[]'::jsonb)
                    from public.order_status_history where order_id = v_order.id)
    );
end $$;
revoke all on function public.track_order(text, text) from public, anon, authenticated;
grant execute on function public.track_order(text, text) to service_role;

-- =====================================================================
-- ROW LEVEL SECURITY
-- Rule of thumb: visitors read only public data, customers see only
-- their own rows, the Super Admin can manage everything.
-- =====================================================================
do $$
declare t text;
begin
    for t in select unnest(array[
        'profiles','categories','category_translations','products','product_translations',
        'product_variants','product_images','addresses','wishlists','carts','cart_items',
        'coupons','coupon_categories','coupon_products','orders','order_items',
        'order_status_history','coupon_redemptions','payments','payment_events','reviews',
        'banners','banner_translations','homepage_sections','homepage_section_translations',
        'homepage_section_products','site_settings','delivery_zones','newsletter_subscribers',
        'inventory_transactions','admin_audit_logs'
    ]) loop
        execute format('alter table public.%I enable row level security', t);
    end loop;
end $$;

-- Admin can do everything on every table
do $$
declare t text;
begin
    for t in select unnest(array[
        'profiles','categories','category_translations','products','product_translations',
        'product_variants','product_images','addresses','wishlists','carts','cart_items',
        'coupons','coupon_categories','coupon_products','orders','order_items',
        'order_status_history','coupon_redemptions','payments','payment_events','reviews',
        'banners','banner_translations','homepage_sections','homepage_section_translations',
        'homepage_section_products','site_settings','delivery_zones','newsletter_subscribers',
        'inventory_transactions','admin_audit_logs'
    ]) loop
        execute format('drop policy if exists "admin_all" on public.%I', t);
        execute format('create policy "admin_all" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
    end loop;
end $$;

-- profiles: own row
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles for select to authenticated using (id = auth.uid());
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles for update to authenticated
    using (id = auth.uid()) with check (id = auth.uid());

-- Public catalogue
drop policy if exists "categories_public" on public.categories;
create policy "categories_public" on public.categories for select to anon, authenticated using (is_active);
drop policy if exists "category_translations_public" on public.category_translations;
create policy "category_translations_public" on public.category_translations for select to anon, authenticated
    using (exists (select 1 from public.categories c where c.id = category_id and c.is_active));

drop policy if exists "products_public" on public.products;
create policy "products_public" on public.products for select to anon, authenticated using (status = 'active');
drop policy if exists "product_translations_public" on public.product_translations;
create policy "product_translations_public" on public.product_translations for select to anon, authenticated
    using (exists (select 1 from public.products p where p.id = product_id and p.status = 'active'));
drop policy if exists "product_variants_public" on public.product_variants;
create policy "product_variants_public" on public.product_variants for select to anon, authenticated
    using (is_active and exists (select 1 from public.products p where p.id = product_id and p.status = 'active'));
drop policy if exists "product_images_public" on public.product_images;
create policy "product_images_public" on public.product_images for select to anon, authenticated
    using (exists (select 1 from public.products p where p.id = product_id and p.status = 'active'));

-- Customer-owned data
drop policy if exists "addresses_own" on public.addresses;
create policy "addresses_own" on public.addresses for all to authenticated
    using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "wishlists_own" on public.wishlists;
create policy "wishlists_own" on public.wishlists for all to authenticated
    using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "carts_own" on public.carts;
create policy "carts_own" on public.carts for all to authenticated
    using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "cart_items_own" on public.cart_items;
create policy "cart_items_own" on public.cart_items for all to authenticated
    using (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid()))
    with check (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid()));
-- (guest carts are handled by the server with the service key, never by the browser)

-- Orders: customers can only READ their own (creating goes through create_order)
drop policy if exists "orders_own_select" on public.orders;
create policy "orders_own_select" on public.orders for select to authenticated using (user_id = auth.uid());
drop policy if exists "order_items_own_select" on public.order_items;
create policy "order_items_own_select" on public.order_items for select to authenticated
    using (exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()));
drop policy if exists "order_history_own_select" on public.order_status_history;
create policy "order_history_own_select" on public.order_status_history for select to authenticated
    using (exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()));
drop policy if exists "payments_own_select" on public.payments;
create policy "payments_own_select" on public.payments for select to authenticated
    using (exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()));
drop policy if exists "redemptions_own_select" on public.coupon_redemptions;
create policy "redemptions_own_select" on public.coupon_redemptions for select to authenticated
    using (user_id = auth.uid());

-- Reviews: public sees approved; customers write only for products they received
drop policy if exists "reviews_public_approved" on public.reviews;
create policy "reviews_public_approved" on public.reviews for select to anon, authenticated using (status = 'approved');
drop policy if exists "reviews_own_select" on public.reviews;
create policy "reviews_own_select" on public.reviews for select to authenticated using (user_id = auth.uid());
drop policy if exists "reviews_own_insert" on public.reviews;
create policy "reviews_own_insert" on public.reviews for insert to authenticated
    with check (
        user_id = auth.uid() and status = 'pending' and is_verified_purchase = true
        and exists (
            select 1 from public.orders o
            join public.order_items oi on oi.order_id = o.id
            where o.user_id = auth.uid() and o.status = 'delivered'
              and oi.product_id = reviews.product_id
        )
    );
drop policy if exists "reviews_own_update" on public.reviews;
create policy "reviews_own_update" on public.reviews for update to authenticated
    using (user_id = auth.uid() and status = 'pending')
    with check (user_id = auth.uid() and status = 'pending');
drop policy if exists "reviews_own_delete" on public.reviews;
create policy "reviews_own_delete" on public.reviews for delete to authenticated using (user_id = auth.uid());

-- Homepage, settings, delivery: public read of public content
drop policy if exists "banners_public" on public.banners;
create policy "banners_public" on public.banners for select to anon, authenticated
    using (is_active and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at >= now()));
drop policy if exists "banner_translations_public" on public.banner_translations;
create policy "banner_translations_public" on public.banner_translations for select to anon, authenticated
    using (exists (select 1 from public.banners b where b.id = banner_id and b.is_active));
drop policy if exists "homepage_sections_public" on public.homepage_sections;
create policy "homepage_sections_public" on public.homepage_sections for select to anon, authenticated using (is_visible);
drop policy if exists "homepage_section_translations_public" on public.homepage_section_translations;
create policy "homepage_section_translations_public" on public.homepage_section_translations for select to anon, authenticated
    using (exists (select 1 from public.homepage_sections s where s.id = section_id and s.is_visible));
drop policy if exists "homepage_section_products_public" on public.homepage_section_products;
create policy "homepage_section_products_public" on public.homepage_section_products for select to anon, authenticated
    using (exists (select 1 from public.homepage_sections s where s.id = section_id and s.is_visible));
drop policy if exists "site_settings_public" on public.site_settings;
create policy "site_settings_public" on public.site_settings for select to anon, authenticated using (is_public);
drop policy if exists "delivery_zones_public" on public.delivery_zones;
create policy "delivery_zones_public" on public.delivery_zones for select to anon, authenticated using (is_active);

-- Coupons, newsletter, inventory, audit: no public access at all.
-- (Newsletter sign-ups and coupon checks are done by the server with the service key.)


-- ===== 003_storage.sql =====
-- =====================================================================
-- Women's House - 003: Image storage (buckets + safe policies)
-- Run this THIRD. Safe to run again.
-- Everyone can VIEW images; only the Super Admin can upload/change/delete.
-- =====================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
    ('product-images',  'product-images',  true, 5242880, array['image/jpeg','image/png','image/webp','image/avif']),
    ('category-images', 'category-images', true, 5242880, array['image/jpeg','image/png','image/webp','image/avif']),
    ('banners',         'banners',         true, 8388608, array['image/jpeg','image/png','image/webp','image/avif']),
    ('brand-assets',    'brand-assets',    true, 2097152, array['image/jpeg','image/png','image/webp','image/x-icon','image/vnd.microsoft.icon'])
on conflict (id) do update set
    public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "wh_public_read" on storage.objects;
create policy "wh_public_read" on storage.objects for select to anon, authenticated
    using (bucket_id in ('product-images','category-images','banners','brand-assets'));

drop policy if exists "wh_admin_insert" on storage.objects;
create policy "wh_admin_insert" on storage.objects for insert to authenticated
    with check (bucket_id in ('product-images','category-images','banners','brand-assets') and public.is_admin());

drop policy if exists "wh_admin_update" on storage.objects;
create policy "wh_admin_update" on storage.objects for update to authenticated
    using (bucket_id in ('product-images','category-images','banners','brand-assets') and public.is_admin())
    with check (bucket_id in ('product-images','category-images','banners','brand-assets') and public.is_admin());

drop policy if exists "wh_admin_delete" on storage.objects;
create policy "wh_admin_delete" on storage.objects for delete to authenticated
    using (bucket_id in ('product-images','category-images','banners','brand-assets') and public.is_admin());


-- ===== 004_starter_data.sql =====
-- =====================================================================
-- Women's House - 004: Starter data (NO fake products)
-- Run this FOURTH. Safe to run again (it never overwrites what you
-- changed later in the Admin Dashboard, except category names/order).
-- Contains: your 5 categories + subcategories (same as the website menu),
-- homepage section slots and basic site settings.
-- =====================================================================

do $$
declare
    data jsonb := '[
      {"slug":"clothing","bn":"পোশাক","en":"Clothing","children":[
        {"slug":"dresses","bn":"ড্রেস","en":"Dresses"},
        {"slug":"three-piece","bn":"থ্রি-পিস","en":"Three Piece"},
        {"slug":"sarees","bn":"শাড়ি","en":"Sarees"},
        {"slug":"tops","bn":"টপস ও টিউনিক","en":"Tops & Tunics"},
        {"slug":"pants","bn":"প্যান্ট ও ট্রাউজার","en":"Pants & Trousers"}]},
      {"slug":"burqa","bn":"বোরকা ও হিজাব","en":"Burqa & Hijab","children":[
        {"slug":"abaya","bn":"আবায়া","en":"Abaya"},
        {"slug":"hijab","bn":"হিজাব","en":"Hijab"},
        {"slug":"niqab","bn":"নিকাব","en":"Niqab"}]},
      {"slug":"bags","bn":"ব্যাগ","en":"Bags","children":[
        {"slug":"handbags","bn":"হ্যান্ডব্যাগ","en":"Handbags"},
        {"slug":"shoulder-bags","bn":"শোল্ডার ব্যাগ","en":"Shoulder Bags"},
        {"slug":"clutches","bn":"ক্লাচ","en":"Clutches"}]},
      {"slug":"cosmetics","bn":"কসমেটিকস","en":"Cosmetics","children":[
        {"slug":"skincare","bn":"স্কিনকেয়ার","en":"Skincare"},
        {"slug":"makeup","bn":"মেকআপ","en":"Makeup"},
        {"slug":"beauty-accessories","bn":"বিউটি অ্যাক্সেসরিজ","en":"Beauty Accessories"}]},
      {"slug":"shoes","bn":"জুতা","en":"Shoes","children":[
        {"slug":"heels","bn":"হিল","en":"Heels"},
        {"slug":"flats","bn":"ফ্ল্যাট","en":"Flats"},
        {"slug":"sandals","bn":"স্যান্ডেল","en":"Sandals"}]}
    ]';
    cat record;
    sub record;
    v_parent uuid;
    v_child uuid;
begin
    for cat in select value, ordinality from jsonb_array_elements(data) with ordinality loop
        insert into public.categories (slug, sort_order)
        values (cat.value->>'slug', cat.ordinality::int)
        on conflict (slug) do update set sort_order = excluded.sort_order
        returning id into v_parent;

        insert into public.category_translations (category_id, locale, name) values
            (v_parent, 'bn', cat.value->>'bn'),
            (v_parent, 'en', cat.value->>'en')
        on conflict (category_id, locale) do update set name = excluded.name;

        for sub in select value, ordinality from jsonb_array_elements(cat.value->'children') with ordinality loop
            insert into public.categories (slug, parent_id, sort_order)
            values (sub.value->>'slug', v_parent, sub.ordinality::int)
            on conflict (slug) do update set parent_id = excluded.parent_id, sort_order = excluded.sort_order
            returning id into v_child;

            insert into public.category_translations (category_id, locale, name) values
                (v_child, 'bn', sub.value->>'bn'),
                (v_child, 'en', sub.value->>'en')
            on conflict (category_id, locale) do update set name = excluded.name;
        end loop;
    end loop;
end $$;

-- ---------- Homepage sections (admin can hide, reorder and pick products) ----------
do $$
declare
    s record;
    v_id uuid;
begin
    for s in select * from (values
        ('new_arrivals',   'new_arrivals',   1, 'নতুন কালেকশন',   'New Arrivals',     'আমাদের সর্বশেষ ফ্যাশন ও বিউটি কালেকশন দেখুন।', 'Explore our latest fashion and beauty collections.'),
        ('featured',       'featured',       2, 'ফিচার্ড পণ্য',     'Featured Products','আমাদের বাছাই করা সেরা পণ্য।',                    'Our hand-picked favourites.'),
        ('best_sellers',   'best_sellers',   3, 'বেস্ট সেলার',      'Best Sellers',     'যেসব পণ্য সবচেয়ে বেশি বিক্রি হচ্ছে।',            'The products customers love most.'),
        ('special_offers', 'special_offers', 4, 'বিশেষ অফার',       'Special Offers',   'সীমিত সময়ের ছাড়ের পণ্য।',                      'Limited-time discounted products.')
    ) as t(key, type, ord, title_bn, title_en, sub_bn, sub_en) loop
        insert into public.homepage_sections (section_key, section_type, sort_order)
        values (s.key, s.type, s.ord)
        on conflict (section_key) do nothing
        returning id into v_id;

        if v_id is not null then
            insert into public.homepage_section_translations (section_id, locale, title, subtitle) values
                (v_id, 'bn', s.title_bn, s.sub_bn),
                (v_id, 'en', s.title_en, s.sub_en)
            on conflict do nothing;
        end if;
        v_id := null;
    end loop;
end $$;

-- ---------- Site settings (change them later in Admin -> Settings) ----------
insert into public.site_settings (key, value, is_public) values
    ('site_name',               '"Women''s House"'::jsonb,                                   true),
    ('default_language',        '"bn"'::jsonb,                                               true),
    ('currency',                '"BDT"'::jsonb,                                              true),
    ('announcement_bar',        '{"enabled":false,"bn":"","en":""}'::jsonb,                  true),
    ('maintenance_mode',        'false'::jsonb,                                              true),
    ('social_links',            '{"facebook":"https://www.facebook.com/womenshouse365676/"}'::jsonb, true),
    ('contact_email',           '""'::jsonb,                                                 true),
    ('contact_phone',           '""'::jsonb,                                                 true),
    ('business_address',        '{"bn":"","en":""}'::jsonb,                                  true),
    ('default_delivery_charge', '120'::jsonb,                                                true),
    ('min_order_amount',        '0'::jsonb,                                                  true),
    ('tax_rate_percent',        '0'::jsonb,                                                  false)
on conflict (key) do nothing;

-- Example delivery zone. EDIT the charges in Admin -> Delivery to match your real rates.
insert into public.delivery_zones (name_bn, name_en, districts, charge)
select 'ঢাকার ভিতরে', 'Inside Dhaka', array['Dhaka','ঢাকা'], 80
where not exists (select 1 from public.delivery_zones);


-- ===== 005_catalog_helpers.sql =====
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


-- ===== 006_grants.sql =====
-- =====================================================================
-- Women's House - 006: Table privileges (REQUIRED on new Supabase projects)
-- Run this SIXTH. Safe to run again.
--
-- New Supabase projects do not give the anon / authenticated roles any
-- access to tables created with SQL. Row Level Security (001-002) still
-- decides WHICH rows each person may see; this file only lets the roles
-- reach the tables at all.
-- =====================================================================

grant usage on schema public to anon, authenticated, service_role;

-- Visitors (not signed in): read-only, and only tables that have a public policy.
grant select on
    public.categories, public.category_translations,
    public.products, public.product_translations, public.product_variants, public.product_images,
    public.banners, public.banner_translations,
    public.homepage_sections, public.homepage_section_translations, public.homepage_section_products,
    public.site_settings, public.delivery_zones, public.reviews
to anon;

-- Signed-in users: table access; the RLS policies still restrict every row
-- (customers: own rows only, Super Admin: everything).
grant select, insert, update, delete on all tables in schema public to authenticated;

-- The server (service key) can do everything.
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;

-- Helper used inside the security policies.
grant execute on function public.is_admin() to anon, authenticated, service_role;

-- Tables created later get the same treatment automatically.
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant usage, select on sequences to authenticated, service_role;


-- ===== 007_extras.sql =====
-- =====================================================================
-- Women's House - 007: Reviews display name + extra site settings
-- Run this SEVENTH. Safe to run again.
-- =====================================================================

-- Reviews show the reviewer's name. It is copied from the profile by the
-- database, so a customer cannot type a fake name.
alter table public.reviews add column if not exists reviewer_name text;

create or replace function public.set_reviewer_name()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
    new.reviewer_name := coalesce(
        nullif(trim((select full_name from public.profiles where id = new.user_id)), ''),
        'Customer'
    );
    return new;
end $$;

drop trigger if exists trg_set_reviewer_name on public.reviews;
create trigger trg_set_reviewer_name before insert on public.reviews
    for each row execute function public.set_reviewer_name();

-- More settings managed from Admin -> Settings.
insert into public.site_settings (key, value, is_public) values
    ('logo_url',      '""'::jsonb, true),
    ('favicon_url',   '""'::jsonb, true),
    ('footer_about',  '{"bn":"","en":""}'::jsonb, true),
    ('page_about',    '{"bn":"","en":""}'::jsonb, true),
    ('page_contact',  '{"bn":"","en":""}'::jsonb, true),
    ('page_faq',      '{"bn":"","en":""}'::jsonb, true),
    ('page_privacy',  '{"bn":"","en":""}'::jsonb, true),
    ('page_terms',    '{"bn":"","en":""}'::jsonb, true),
    ('page_returns',  '{"bn":"","en":""}'::jsonb, true)
on conflict (key) do nothing;


-- ===== 008_order_status_guard.sql =====
-- Women's House - 008: stop cancelled/returned orders going back into active statuses.
-- Without this a returned order could be re-opened and cancelled again, adding stock twice.
-- Changes no existing data. Safe to run again.
create or replace function public.guard_order_status_flow()
returns trigger language plpgsql set search_path = public as $$
begin
    if old.status = 'returned' and new.status not in ('returned', 'refunded') then
        raise exception 'ORDER_RETURNED';
    end if;
    return new;
end $$;

drop trigger if exists trg_guard_status_flow on public.orders;
create trigger trg_guard_status_flow before update of status on public.orders
    for each row execute function public.guard_order_status_flow();


-- ===== 009_multiple_admins.sql =====
-- Women's House - 009: several admins. is_owner = Super Admin. Safe to run again.
alter table public.profiles add column if not exists is_owner boolean not null default false;
update public.profiles set is_owner = true
 where role = 'super_admin' and not exists (select 1 from public.profiles where is_owner);

create or replace function public.is_owner()
returns boolean language sql stable security definer set search_path = public as $$
    select exists (select 1 from public.profiles
        where id = auth.uid() and role = 'super_admin' and is_owner and is_active);
$$;

-- auth.uid() is null for the server secret key and the SQL Editor.
create or replace function public.protect_profile_privileges()
returns trigger language plpgsql security definer set search_path = public as $$
begin
    if auth.uid() is null then
        return case when tg_op = 'DELETE' then old else new end;
    end if;
    if tg_op = 'INSERT' then
        if new.role <> 'customer' or new.is_owner then raise exception 'Not allowed'; end if;
        return new;
    end if;
    if tg_op = 'DELETE' then
        if old.role = 'super_admin' and not public.is_owner() then raise exception 'Not allowed'; end if;
        return old;
    end if;
    if new.role is distinct from old.role or new.is_owner is distinct from old.is_owner then
        raise exception 'Role cannot be changed this way';
    end if;
    if new.is_active is distinct from old.is_active
       and not (public.is_owner() or (public.is_admin() and old.role = 'customer')) then
        raise exception 'Not allowed to change account status';
    end if;
    return new;
end $$;
drop trigger if exists trg_protect_profile on public.profiles;
create trigger trg_protect_profile before insert or update or delete on public.profiles
    for each row execute function public.protect_profile_privileges();

-- Website settings: only the Super Admin may change them.
create or replace function public.protect_site_settings()
returns trigger language plpgsql security definer set search_path = public as $$
begin
    if auth.uid() is not null and not public.is_owner() then raise exception 'Super Admin only'; end if;
    return case when tg_op = 'DELETE' then old else new end;
end $$;
drop trigger if exists trg_protect_settings on public.site_settings;
create trigger trg_protect_settings before insert or update or delete on public.site_settings
    for each row execute function public.protect_site_settings();


-- ===== 010_rbac.sql =====
-- Women's House - 010: roles, permissions, notes and activity log. Run after 001-009. Safe to run again.
-- Deletes no business data.

create table if not exists public.roles (key text primary key, name_bn text not null, sort_order int not null default 0);
create table if not exists public.permissions (key text primary key);
create table if not exists public.role_permissions (
    role_key text not null references public.roles(key) on delete cascade,
    permission_key text not null references public.permissions(key) on delete cascade,
    primary key (role_key, permission_key)
);

insert into public.roles (key, name_bn, sort_order) values
 ('super_admin','সুপার অ্যাডমিন',1), ('operations_manager','অপারেশনস ম্যানেজার',2), ('order_manager','অর্ডার ম্যানেজার',3),
 ('product_manager','প্রোডাক্ট ম্যানেজার',4), ('customer_support','কাস্টমার সাপোর্ট',5)
on conflict (key) do nothing;

insert into public.permissions (key) select unnest(string_to_array(
 'dashboard.view,orders.view,orders.create,orders.update,orders.cancel,orders.delete,products.view,products.create,products.update,products.delete,categories.manage,inventory.view,inventory.update,customers.view,customers.update,reviews.view,reviews.manage,coupons.manage,delivery.manage,homepage.manage,newsletter.manage,reports.view,settings.view,settings.manage,admins.view,admins.create,admins.update,admins.deactivate,admins.assign_role,audit_logs.view', ','))
on conflict do nothing;

-- Default permissions, filled only for a role that has none, so later adjustments survive a re-run.
insert into public.role_permissions (role_key, permission_key)
select d.role_key, p from (values
 ('super_admin', (select string_agg(key, ',') from public.permissions)),
 ('operations_manager', 'dashboard.view,orders.view,orders.create,orders.update,orders.cancel,products.view,products.create,products.update,products.delete,categories.manage,inventory.view,inventory.update,customers.view,customers.update,reviews.view,reviews.manage,coupons.manage,delivery.manage,homepage.manage,reports.view'),
 ('order_manager', 'dashboard.view,orders.view,orders.update,orders.cancel'),
 ('product_manager', 'dashboard.view,products.view,products.create,products.update,products.delete,categories.manage,inventory.view,inventory.update,reviews.view'),
 ('customer_support', 'dashboard.view,orders.view,customers.view,reviews.view,reviews.manage')
) as d(role_key, list), unnest(string_to_array(d.list, ',')) as p
where not exists (select 1 from public.role_permissions r where r.role_key = d.role_key)
on conflict do nothing;

-- Existing admins keep access: owner -> super_admin, other admins -> operations_manager.
alter table public.profiles add column if not exists admin_role text references public.roles(key);
update public.profiles set admin_role = case when is_owner then 'super_admin' else 'operations_manager' end
 where role = 'super_admin' and admin_role is null;

create or replace function public.sync_admin_role()
returns trigger language plpgsql security definer set search_path = public as $$
begin
    if new.role <> 'super_admin' then return new; end if;
    if tg_op = 'UPDATE' and new.admin_role is not distinct from old.admin_role and new.is_owner is distinct from old.is_owner then
        new.admin_role := case when new.is_owner then 'super_admin' else 'operations_manager' end;
    end if;
    new.admin_role := coalesce(new.admin_role, case when new.is_owner then 'super_admin' else 'operations_manager' end);
    new.is_owner := new.admin_role = 'super_admin';
    return new;
end $$;
drop trigger if exists trg_sync_admin_role on public.profiles;
create trigger trg_sync_admin_role before insert or update on public.profiles
    for each row execute function public.sync_admin_role();

create or replace function public.has_permission(p text)
returns boolean language sql stable security definer set search_path = public as $$
    select exists (
        select 1 from public.profiles u
        where u.id = auth.uid() and u.role = 'super_admin' and u.is_active
          and (u.is_owner or exists (select 1 from public.role_permissions r where r.role_key = u.admin_role and r.permission_key = p)));
$$;

create or replace function public.my_permissions()
returns text[] language sql stable security definer set search_path = public as $$
    select coalesce(array_agg(key), '{}') from public.permissions where public.has_permission(key);
$$;
grant execute on function public.has_permission(text), public.my_permissions() to anon, authenticated, service_role;

-- Nobody changes their own or anyone's role from the browser; the server key does it.
create or replace function public.protect_profile_privileges()
returns trigger language plpgsql security definer set search_path = public as $$
begin
    if auth.uid() is null then return case when tg_op = 'DELETE' then old else new end; end if;
    if tg_op = 'INSERT' then
        if new.role <> 'customer' or new.is_owner or new.admin_role is not null then raise exception 'Not allowed'; end if;
        return new;
    end if;
    if tg_op = 'DELETE' then
        if old.role = 'super_admin' then raise exception 'Not allowed'; end if;
        return old;
    end if;
    if new.role is distinct from old.role or new.is_owner is distinct from old.is_owner or new.admin_role is distinct from old.admin_role then
        raise exception 'Role cannot be changed this way';
    end if;
    if new.is_active is distinct from old.is_active
       and not (public.has_permission('admins.deactivate') or (old.role = 'customer' and public.has_permission('customers.update'))) then
        raise exception 'Not allowed to change account status';
    end if;
    return new;
end $$;

-- At least one active Super Admin, even for the server key.
create or replace function public.keep_one_super_admin()
returns trigger language plpgsql security definer set search_path = public as $$
begin
    if old.role = 'super_admin' and old.is_owner and old.is_active
       and (tg_op = 'DELETE' or not (new.role = 'super_admin' and new.is_owner and new.is_active)) then
        perform pg_advisory_xact_lock(7710);
        if not exists (select 1 from public.profiles where id <> old.id and role = 'super_admin' and is_owner and is_active) then
            raise exception 'LAST_SUPER_ADMIN';
        end if;
    end if;
    return case when tg_op = 'DELETE' then old else new end;
end $$;
drop trigger if exists trg_z_keep_super_admin on public.profiles;
create trigger trg_z_keep_super_admin before update or delete on public.profiles
    for each row execute function public.keep_one_super_admin();

create or replace function public.protect_site_settings()
returns trigger language plpgsql security definer set search_path = public as $$
begin
    if auth.uid() is not null and not public.has_permission('settings.manage') then raise exception 'Not allowed'; end if;
    return case when tg_op = 'DELETE' then old else new end;
end $$;

create table if not exists public.admin_notes (
    id uuid primary key default gen_random_uuid(),
    entity_type text not null check (entity_type in ('order','customer')),
    entity_id uuid not null,
    body text not null check (length(body) between 1 and 1000),
    author_id uuid default auth.uid() references public.profiles(id) on delete set null,
    created_at timestamptz not null default now()
);
grant select, insert on public.admin_notes to authenticated;
grant all on public.admin_notes, public.roles, public.permissions, public.role_permissions to service_role;
grant select on public.roles, public.permissions, public.role_permissions to authenticated;

-- ---------- Row Level Security by permission ----------
do $$
declare r record; t record; cmd text; expr text;
begin
    foreach cmd in array array['roles','permissions','role_permissions','admin_notes'] loop
        execute format('alter table public.%I enable row level security', cmd);
    end loop;
    -- table, who may read, who may insert, who may update, who may delete ('' = nobody). Lists mean "any of".
    for t in select * from (values
     ('categories','categories.manage,products.view','categories.manage','categories.manage','categories.manage'),
     ('category_translations','categories.manage,products.view','categories.manage','categories.manage','categories.manage'),
     ('products','products.view,orders.view','products.create','products.update','products.delete'),
     ('product_translations','products.view,orders.view','products.create,products.update','products.update','products.update'),
     ('product_variants','products.view,inventory.view,orders.view','products.create,products.update','products.update,inventory.update','products.update'),
     ('product_images','products.view,orders.view','products.create,products.update','products.update','products.update,products.delete'),
     ('addresses','customers.view','customers.update','customers.update','customers.update'),
     ('wishlists','customers.view','','',''), ('carts','customers.view','','',''), ('cart_items','customers.view','','',''),
     ('coupons','coupons.manage','coupons.manage','coupons.manage','coupons.manage'),
     ('coupon_categories','coupons.manage','coupons.manage','coupons.manage','coupons.manage'),
     ('coupon_products','coupons.manage','coupons.manage','coupons.manage','coupons.manage'),
     ('coupon_redemptions','coupons.manage,orders.view','','',''),
     ('orders','orders.view,customers.view,reports.view','','orders.update',''),
     ('order_items','orders.view,customers.view,reports.view','','',''),
     ('order_status_history','orders.view','','',''),
     ('payments','orders.view,reports.view','orders.update','orders.update',''),
     ('payment_events','reports.view','','',''),
     ('reviews','reviews.view,reviews.manage','','reviews.manage','reviews.manage'),
     ('banners','homepage.manage','homepage.manage','homepage.manage','homepage.manage'),
     ('banner_translations','homepage.manage','homepage.manage','homepage.manage','homepage.manage'),
     ('homepage_sections','homepage.manage','homepage.manage','homepage.manage','homepage.manage'),
     ('homepage_section_translations','homepage.manage','homepage.manage','homepage.manage','homepage.manage'),
     ('homepage_section_products','homepage.manage','homepage.manage','homepage.manage','homepage.manage'),
     ('site_settings','settings.view,delivery.manage,homepage.manage','settings.manage','settings.manage','settings.manage'),
     ('delivery_zones','delivery.manage,orders.view','delivery.manage','delivery.manage','delivery.manage'),
     ('newsletter_subscribers','newsletter.manage','newsletter.manage','newsletter.manage','newsletter.manage'),
     ('inventory_transactions','inventory.view','','',''),
     ('admin_audit_logs','audit_logs.view','','','')
    ) as m(tbl, rd, ins, upd, del)
    loop
        execute format('drop policy if exists "admin_all" on public.%I', t.tbl);
        for r in select * from (values ('select', t.rd), ('insert', t.ins), ('update', t.upd), ('delete', t.del)) as o(op, list) loop
            execute format('drop policy if exists "rbac_%s" on public.%I', r.op, t.tbl);
            continue when r.list = '';
            select string_agg(format('public.has_permission(%L)', x), ' or ') into expr from unnest(string_to_array(r.list, ',')) x;
            if r.op = 'insert' then
                execute format('create policy "rbac_insert" on public.%I for insert to authenticated with check (%s)', t.tbl, expr);
            elsif r.op = 'update' then
                execute format('create policy "rbac_update" on public.%I for update to authenticated using (%s) with check (%s)', t.tbl, expr, expr);
            else
                execute format('create policy "rbac_%s" on public.%I for %s to authenticated using (%s)', r.op, t.tbl, r.op, expr);
            end if;
        end loop;
    end loop;
end $$;

drop policy if exists "admin_all" on public.profiles;
drop policy if exists "rbac_select" on public.profiles;
create policy "rbac_select" on public.profiles for select to authenticated
    using (public.has_permission('admins.view') or public.has_permission('audit_logs.view')
           or (role = 'customer' and public.has_permission('customers.view')));
drop policy if exists "rbac_update" on public.profiles;
create policy "rbac_update" on public.profiles for update to authenticated
    using (role = 'customer' and public.has_permission('customers.update'))
    with check (role = 'customer' and public.has_permission('customers.update'));

-- Existing actions write their own log line.
drop policy if exists "rbac_insert" on public.admin_audit_logs;
create policy "rbac_insert" on public.admin_audit_logs for insert to authenticated
    with check (public.is_admin() and admin_id = auth.uid());

drop policy if exists "rbac_read" on public.roles;
create policy "rbac_read" on public.roles for select to authenticated using (public.is_admin());
drop policy if exists "rbac_read" on public.permissions;
create policy "rbac_read" on public.permissions for select to authenticated using (public.is_admin());
drop policy if exists "rbac_read" on public.role_permissions;
create policy "rbac_read" on public.role_permissions for select to authenticated using (public.is_admin());

drop policy if exists "notes_read" on public.admin_notes;
create policy "notes_read" on public.admin_notes for select to authenticated
    using (public.has_permission(case entity_type when 'order' then 'orders.view' else 'customers.view' end));
drop policy if exists "notes_add" on public.admin_notes;
create policy "notes_add" on public.admin_notes for insert to authenticated
    with check (author_id = auth.uid() and public.has_permission(case entity_type when 'order' then 'orders.view' else 'customers.view' end));

-- ---------- Official functions check the exact permission ----------
create or replace function public.admin_update_order_status(p_order_id uuid, p_new public.order_status, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
    if not public.has_permission(case when p_new::text = 'cancelled' then 'orders.cancel' else 'orders.update' end) then
        raise exception 'FORBIDDEN';
    end if;
    perform public._apply_order_status(p_order_id, p_new, p_note, auth.uid());
    perform public.log_admin_action('order_status_changed', 'order', p_order_id::text,
        jsonb_build_object('new_status', p_new, 'note', p_note));
end $$;

create or replace function public.admin_adjust_stock(p_variant_id uuid, p_change int, p_reason public.inventory_reason, p_note text default null)
returns int language plpgsql security definer set search_path = public as $$
declare v_new int;
begin
    if not (public.has_permission('inventory.update') or public.has_permission('products.update')) then raise exception 'FORBIDDEN'; end if;
    if p_change = 0 then raise exception 'NO_CHANGE'; end if;
    update public.product_variants set stock_quantity = stock_quantity + p_change
     where id = p_variant_id returning stock_quantity into v_new;
    if not found then raise exception 'VARIANT_NOT_FOUND'; end if;
    insert into public.inventory_transactions (variant_id, change_quantity, quantity_after, reason, note, created_by)
    values (p_variant_id, p_change, v_new, p_reason, p_note, auth.uid());
    perform public.log_admin_action('stock_adjusted', 'variant', p_variant_id::text,
        jsonb_build_object('change', p_change, 'reason', p_reason, 'note', p_note));
    return v_new;
end $$;

-- ---------- Before/after activity log ----------
create or replace function public.audit_row_change()
returns trigger language plpgsql security definer set search_path = public as $$
declare o jsonb := case when tg_op = 'INSERT' then '{}'::jsonb else to_jsonb(old) end;
        n jsonb := case when tg_op = 'DELETE' then '{}'::jsonb else to_jsonb(new) end;
        diff jsonb;
begin
    if auth.uid() is null or not public.is_admin() then return null; end if;
    select jsonb_object_agg(k, jsonb_build_object('before', o -> k, 'after', n -> k)) into diff
      from jsonb_object_keys(o || n) k
     where k <> 'updated_at' and (o -> k) is distinct from (n -> k);
    if diff is not null then
        insert into public.admin_audit_logs (admin_id, action, entity_type, entity_id, details)
        values (auth.uid(), tg_table_name || ':' || lower(tg_op), tg_table_name,
                coalesce(n ->> 'id', o ->> 'id', n ->> 'key', o ->> 'key'), diff);
    end if;
    return null;
end $$;
do $$
declare t text;
begin
    foreach t in array array['products','product_variants','orders','coupons','categories','profiles','site_settings','banners','delivery_zones'] loop
        execute format('drop trigger if exists trg_audit on public.%I', t);
        execute format('create trigger trg_audit after insert or update or delete on public.%I for each row execute function public.audit_row_change()', t);
    end loop;
end $$;

-- ---------- Image uploads by permission ----------
do $$
declare cond text := $c$((bucket_id = 'product-images' and (public.has_permission('products.create') or public.has_permission('products.update')))
  or (bucket_id = 'category-images' and public.has_permission('categories.manage'))
  or (bucket_id = 'banners' and public.has_permission('homepage.manage'))
  or (bucket_id = 'brand-assets' and public.has_permission('settings.manage')))$c$;
begin
    drop policy if exists "wh_admin_insert" on storage.objects;
    drop policy if exists "wh_admin_update" on storage.objects;
    drop policy if exists "wh_admin_delete" on storage.objects;
    execute 'create policy "wh_admin_insert" on storage.objects for insert to authenticated with check ' || cond;
    execute 'create policy "wh_admin_update" on storage.objects for update to authenticated using ' || cond || ' with check ' || cond;
    execute 'create policy "wh_admin_delete" on storage.objects for delete to authenticated using ' || cond;
end $$;
