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
