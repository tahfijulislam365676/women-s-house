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
