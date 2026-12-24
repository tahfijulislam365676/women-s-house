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
