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
