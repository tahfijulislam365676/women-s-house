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
