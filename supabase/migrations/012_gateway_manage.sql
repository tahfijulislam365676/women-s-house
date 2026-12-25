-- Custom name per gateway, and permission to delete one. Run after 011.
alter table public.payment_gateways add column if not exists label text not null default '';
grant delete on public.payment_gateways to service_role;
