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
