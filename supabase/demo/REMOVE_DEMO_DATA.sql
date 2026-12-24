-- Removes only the demo rows added by ADD_DEMO_DATA.sql. Real products, orders and customers stay.
begin;
-- Orders are permanent records, so the delete guard is switched off for this one transaction.
alter table public.orders disable trigger trg_no_delete_orders;
alter table public.order_items disable trigger trg_no_delete_order_items;
alter table public.order_status_history disable trigger trg_no_delete_status_history;
delete from public.orders where order_number like 'DEMO-%' and idempotency_key like 'demo-order-%';
alter table public.orders enable trigger trg_no_delete_orders;
alter table public.order_items enable trigger trg_no_delete_order_items;
alter table public.order_status_history enable trigger trg_no_delete_status_history;

delete from public.products where sku like 'DEMO-%' and id::text like 'd0000000-%';
delete from public.banners where id::text like 'd2000000-%';
delete from public.coupons where code in ('DEMO5','DEMO10','DEMO15') and used_count = 0;
delete from public.newsletter_subscribers where email like '%@demo.invalid';
update public.categories set image_url = null where image_url like '/images/demo/%';
delete from auth.users where email like 'customer_@demo.invalid';
commit;
