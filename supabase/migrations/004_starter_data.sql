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
