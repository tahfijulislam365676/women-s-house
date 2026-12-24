-- =====================================================================
-- OPTIONAL test product (no image). Run in SQL Editor to see the shop working.
-- Delete it afterwards with the command at the bottom.
-- =====================================================================
with cat as (
    select id from public.categories where slug = 'dresses'
), parent as (
    select id from public.categories where slug = 'clothing'
), p as (
    insert into public.products (sku, slug, category_id, subcategory_id, price, discount_price, status, is_new_arrival, is_featured)
    select 'TEST-001', 'test-dress', parent.id, cat.id, 3500, 2900, 'active', true, true
    from cat, parent
    on conflict (slug) do nothing
    returning id
), tr as (
    insert into public.product_translations (product_id, locale, name, title, description)
    select id, 'bn', 'টেস্ট ড্রেস', 'আরামদায়ক ও স্টাইলিশ', 'এটি একটি টেস্ট পণ্য।' from p
    union all
    select id, 'en', 'Test Dress', 'Comfortable and stylish', 'This is a test product.' from p
    returning 1
)
insert into public.product_variants (product_id, sku, options, stock_quantity)
select id, 'TEST-001-M-BLK', '{"size":"M","color":"Black"}'::jsonb, 10 from p
union all
select id, 'TEST-001-L-BLK', '{"size":"L","color":"Black"}'::jsonb, 5 from p
union all
select id, 'TEST-001-M-RED', '{"size":"M","color":"Red"}'::jsonb, 0 from p;

-- To remove the test product:
-- delete from public.products where slug = 'test-dress';
