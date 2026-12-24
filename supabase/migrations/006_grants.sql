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
