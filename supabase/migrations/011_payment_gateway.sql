-- Online payment gateway settings. RLS is on with no policy: only the server (service role) can read it.
create table if not exists public.payment_gateways (
    provider text primary key,
    enabled boolean not null default false,
    sandbox boolean not null default true,
    credentials text not null, -- AES-256-GCM encrypted
    updated_at timestamptz not null default now()
);
alter table public.payment_gateways enable row level security;
revoke all on public.payment_gateways from anon, authenticated;
grant select, insert, update on public.payment_gateways to service_role;
