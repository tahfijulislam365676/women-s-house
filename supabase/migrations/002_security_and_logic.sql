-- =====================================================================
-- Women's House - 002: Security (RLS), roles and order/stock logic
-- Run this SECOND (after 001). Safe to run again.
-- =====================================================================

-- ---------- Who is an admin? ----------
create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public as $$
    select exists (
        select 1 from public.profiles
        where id = auth.uid() and role = 'super_admin' and is_active
    );
$$;

-- ---------- Create a profile automatically when someone registers ----------
-- NOTE: role is NEVER read from user input. Everyone starts as 'customer'.
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
    insert into public.profiles (id, email, full_name, phone)
    values (
        new.id,
        new.email,
        nullif(trim(coalesce(new.raw_user_meta_data->>'full_name', '')), ''),
        nullif(trim(coalesce(new.raw_user_meta_data->>'phone', '')), '')
    )
    on conflict (id) do nothing;
    return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
    after insert on auth.users
    for each row execute function public.handle_new_user();

-- ---------- Nobody can make themselves admin ----------
-- Role changes are only possible from the Supabase SQL Editor / service key
-- (where auth.uid() is null), never from the website with a user login.
create or replace function public.protect_profile_privileges()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
    if new.role is distinct from old.role and auth.uid() is not null then
        raise exception 'Role can only be changed from the Supabase dashboard';
    end if;
    if new.is_active is distinct from old.is_active
       and auth.uid() is not null and not public.is_admin() then
        raise exception 'Not allowed to change account status';
    end if;
    return new;
end $$;

drop trigger if exists trg_protect_profile on public.profiles;
create trigger trg_protect_profile
    before update on public.profiles
    for each row execute function public.protect_profile_privileges();

-- ---------- Orders: money columns and status cannot be edited directly ----------
-- Status changes go through admin_update_order_status(); totals never change.
create or replace function public.guard_order_update()
returns trigger
language plpgsql as $$
begin
    if coalesce(current_setting('app.order_rpc', true), '') = '1' then
        return new;
    end if;
    if new.status is distinct from old.status
       or new.subtotal is distinct from old.subtotal
       or new.item_discount_total is distinct from old.item_discount_total
       or new.coupon_code is distinct from old.coupon_code
       or new.coupon_discount is distinct from old.coupon_discount
       or new.delivery_charge is distinct from old.delivery_charge
       or new.grand_total is distinct from old.grand_total
       or new.user_id is distinct from old.user_id
       or new.order_number is distinct from old.order_number then
        raise exception 'Order status and totals can only be changed through the official functions';
    end if;
    return new;
end $$;

drop trigger if exists trg_guard_order on public.orders;
create trigger trg_guard_order
    before update on public.orders
    for each row execute function public.guard_order_update();

-- ---------- Finished orders are permanent records ----------
-- Orders cannot be deleted; order lines and the status history cannot be rewritten.
create or replace function public.prevent_order_delete()
returns trigger language plpgsql as $$
begin
    raise exception 'Orders and their history cannot be deleted. Cancel the order instead.';
end $$;

drop trigger if exists trg_no_delete_orders on public.orders;
create trigger trg_no_delete_orders before delete on public.orders
    for each row execute function public.prevent_order_delete();
drop trigger if exists trg_no_delete_order_items on public.order_items;
create trigger trg_no_delete_order_items before delete on public.order_items
    for each row execute function public.prevent_order_delete();
drop trigger if exists trg_no_delete_status_history on public.order_status_history;
create trigger trg_no_delete_status_history before delete on public.order_status_history
    for each row execute function public.prevent_order_delete();

create or replace function public.guard_order_items_update()
returns trigger language plpgsql as $$
begin
    -- product_id / variant_id may become NULL when a product is deleted; nothing else may change.
    if new.order_id is distinct from old.order_id
       or new.sku is distinct from old.sku
       or new.unit_price is distinct from old.unit_price
       or new.final_unit_price is distinct from old.final_unit_price
       or new.quantity is distinct from old.quantity
       or new.line_total is distinct from old.line_total then
        raise exception 'Order lines cannot be changed after the order is placed';
    end if;
    return new;
end $$;
drop trigger if exists trg_guard_order_items on public.order_items;
create trigger trg_guard_order_items before update on public.order_items
    for each row execute function public.guard_order_items_update();

create or replace function public.guard_status_history_update()
returns trigger language plpgsql as $$
begin
    -- only "changed_by" may become NULL (when a user account is removed)
    if new.order_id is distinct from old.order_id
       or new.to_status is distinct from old.to_status
       or new.from_status is distinct from old.from_status
       or new.note is distinct from old.note then
        raise exception 'Order history cannot be changed';
    end if;
    return new;
end $$;
drop trigger if exists trg_guard_status_history on public.order_status_history;
create trigger trg_guard_status_history before update on public.order_status_history
    for each row execute function public.guard_status_history_update();

-- ---------- Product rating is recalculated from approved reviews ----------
create or replace function public.refresh_product_rating()
returns trigger
language plpgsql security definer set search_path = public as $$
declare v_product uuid;
begin
    if tg_op = 'DELETE' then
        v_product := old.product_id;
    else
        v_product := new.product_id;
    end if;
    update public.products p set
        rating_avg = coalesce((select round(avg(rating)::numeric, 2) from public.reviews
                               where product_id = v_product and status = 'approved'), 0),
        review_count = (select count(*) from public.reviews
                        where product_id = v_product and status = 'approved')
    where p.id = v_product;
    return null;
end $$;

drop trigger if exists trg_refresh_rating on public.reviews;
create trigger trg_refresh_rating
    after insert or update or delete on public.reviews
    for each row execute function public.refresh_product_rating();

-- ---------- Audit helper ----------
create or replace function public.log_admin_action(p_action text, p_entity_type text, p_entity_id text, p_details jsonb)
returns void
language sql security definer set search_path = public as $$
    insert into public.admin_audit_logs(admin_id, action, entity_type, entity_id, details)
    values (auth.uid(), p_action, p_entity_type, p_entity_id, p_details);
$$;
revoke all on function public.log_admin_action(text, text, text, jsonb) from public, anon, authenticated;

-- =====================================================================
-- CREATE ORDER (server only). Prices, stock and coupon are all checked
-- here in the database, in ONE transaction, so overselling is impossible.
-- p_items example: [{"variant_id":"<uuid>","quantity":2}]
-- =====================================================================
create or replace function public.create_order(
    p_user_id uuid,
    p_idempotency_key text,
    p_customer_name text,
    p_phone text,
    p_email text,
    p_district text,
    p_area text,
    p_address_line text,
    p_delivery_note text,
    p_payment_method public.payment_method,
    p_coupon_code text,
    p_items jsonb
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
    v_order_id uuid;
    v_line record;
    v_v record;
    v_coupon public.coupons%rowtype;
    v_subtotal numeric(12,2) := 0;
    v_item_discount numeric(12,2) := 0;
    v_after_items numeric(12,2);
    v_eligible numeric(12,2);
    v_coupon_discount numeric(12,2) := 0;
    v_delivery numeric(12,2);
    v_min_order numeric(12,2);
    v_grand numeric(12,2);
    v_base numeric(12,2);
    v_final numeric(12,2);
    v_name_bn text;
    v_name_en text;
    v_img text;
    v_new_stock int;
    v_uses int;
    v_payment_id uuid;
begin
    perform set_config('app.order_rpc', '1', true);

    if p_idempotency_key is null or length(p_idempotency_key) < 8 then
        raise exception 'INVALID_IDEMPOTENCY_KEY';
    end if;

    -- Same key again = same order (double click / retry safe)
    perform pg_advisory_xact_lock(hashtext(p_idempotency_key));
    select id into v_order_id from public.orders where idempotency_key = p_idempotency_key;
    if found then
        return v_order_id;
    end if;

    if coalesce(trim(p_customer_name), '') = '' or coalesce(trim(p_phone), '') = ''
       or coalesce(trim(p_district), '') = '' or coalesce(trim(p_address_line), '') = '' then
        raise exception 'MISSING_DELIVERY_INFO';
    end if;
    if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
        raise exception 'EMPTY_CART';
    end if;

    insert into public.orders (
        user_id, idempotency_key, customer_name, phone, email, district, area,
        address_line, delivery_note, payment_method, subtotal, grand_total
    ) values (
        p_user_id, p_idempotency_key, trim(p_customer_name), trim(p_phone), nullif(trim(p_email), ''),
        trim(p_district), nullif(trim(p_area), ''), trim(p_address_line), nullif(trim(p_delivery_note), ''),
        p_payment_method, 0, 0
    ) returning id into v_order_id;

    -- Lines are processed in variant-id order so two orders never deadlock.
    for v_line in
        select x.variant_id, sum(x.quantity)::int as quantity
        from jsonb_to_recordset(p_items) as x(variant_id uuid, quantity int)
        group by x.variant_id
        order by x.variant_id
    loop
        if v_line.quantity is null or v_line.quantity <= 0 or v_line.quantity > 100 then
            raise exception 'INVALID_QUANTITY';
        end if;

        select pv.id, pv.product_id, pv.sku, pv.options, pv.price as v_price,
               pv.discount_price as v_discount, pv.stock_quantity, pv.is_active,
               p.price as p_price, p.discount_price as p_discount, p.status as p_status
          into v_v
          from public.product_variants pv
          join public.products p on p.id = pv.product_id
         where pv.id = v_line.variant_id
           for update of pv;

        if not found then
            raise exception 'VARIANT_NOT_FOUND' using detail = v_line.variant_id::text;
        end if;
        if not v_v.is_active or v_v.p_status <> 'active' then
            raise exception 'PRODUCT_UNAVAILABLE' using detail = v_line.variant_id::text;
        end if;
        if v_v.stock_quantity < v_line.quantity then
            raise exception 'OUT_OF_STOCK' using detail = v_line.variant_id::text;
        end if;

        -- Price is decided here, never by the browser.
        v_base := coalesce(v_v.v_price, v_v.p_price);
        if v_v.v_price is not null then
            v_final := coalesce(v_v.v_discount, v_v.v_price);
        else
            v_final := coalesce(v_v.v_discount, v_v.p_discount, v_v.p_price);
        end if;

        select name into v_name_bn from public.product_translations where product_id = v_v.product_id and locale = 'bn';
        select name into v_name_en from public.product_translations where product_id = v_v.product_id and locale = 'en';

        select url into v_img
          from public.product_images
         where product_id = v_v.product_id and (variant_id = v_v.id or variant_id is null)
         order by (variant_id = v_v.id) desc nulls last, is_primary desc, sort_order
         limit 1;

        insert into public.order_items (
            order_id, product_id, variant_id, product_name_bn, product_name_en, sku,
            variant_options, image_url, unit_price, final_unit_price, quantity, line_total
        ) values (
            v_order_id, v_v.product_id, v_v.id, coalesce(v_name_bn, v_name_en), coalesce(v_name_en, v_name_bn),
            v_v.sku, v_v.options, v_img, v_base, v_final, v_line.quantity, v_final * v_line.quantity
        );

        update public.product_variants
           set stock_quantity = stock_quantity - v_line.quantity
         where id = v_v.id
        returning stock_quantity into v_new_stock;

        insert into public.inventory_transactions (variant_id, change_quantity, quantity_after, reason, order_id)
        values (v_v.id, -v_line.quantity, v_new_stock, 'sale', v_order_id);

        v_subtotal := v_subtotal + v_base * v_line.quantity;
        v_item_discount := v_item_discount + (v_base - v_final) * v_line.quantity;
    end loop;

    v_after_items := v_subtotal - v_item_discount;

    -- Minimum order amount (Admin -> Settings)
    select (value #>> '{}')::numeric into v_min_order from public.site_settings where key = 'min_order_amount';
    if coalesce(v_min_order, 0) > v_after_items then
        raise exception 'BELOW_MIN_ORDER' using detail = v_min_order::text;
    end if;

    -- Coupon
    if p_coupon_code is not null and trim(p_coupon_code) <> '' then
        select * into v_coupon from public.coupons where code = upper(trim(p_coupon_code)) for update;
        if not found or not v_coupon.is_active
           or (v_coupon.starts_at is not null and v_coupon.starts_at > now())
           or (v_coupon.expires_at is not null and v_coupon.expires_at < now()) then
            raise exception 'COUPON_INVALID';
        end if;
        if v_coupon.usage_limit is not null and v_coupon.used_count >= v_coupon.usage_limit then
            raise exception 'COUPON_LIMIT_REACHED';
        end if;
        if v_coupon.per_customer_limit is not null then
            if p_user_id is null then
                raise exception 'COUPON_LOGIN_REQUIRED';
            end if;
            select count(*) into v_uses from public.coupon_redemptions
             where coupon_id = v_coupon.id and user_id = p_user_id;
            if v_uses >= v_coupon.per_customer_limit then
                raise exception 'COUPON_LIMIT_REACHED';
            end if;
        end if;
        if v_after_items < v_coupon.min_purchase then
            raise exception 'COUPON_MIN_PURCHASE' using detail = v_coupon.min_purchase::text;
        end if;

        if exists (select 1 from public.coupon_categories where coupon_id = v_coupon.id)
           or exists (select 1 from public.coupon_products where coupon_id = v_coupon.id) then
            select coalesce(sum(oi.line_total), 0) into v_eligible
              from public.order_items oi
              join public.products p on p.id = oi.product_id
             where oi.order_id = v_order_id
               and (
                    p.id in (select product_id from public.coupon_products where coupon_id = v_coupon.id)
                 or p.category_id in (select category_id from public.coupon_categories where coupon_id = v_coupon.id)
                 or p.subcategory_id in (select category_id from public.coupon_categories where coupon_id = v_coupon.id)
               );
        else
            v_eligible := v_after_items;
        end if;
        if v_eligible <= 0 then
            raise exception 'COUPON_NOT_APPLICABLE';
        end if;

        if v_coupon.discount_type = 'percentage' then
            v_coupon_discount := round(v_eligible * v_coupon.discount_value / 100, 2);
        else
            v_coupon_discount := v_coupon.discount_value;
        end if;
        if v_coupon.max_discount is not null then
            v_coupon_discount := least(v_coupon_discount, v_coupon.max_discount);
        end if;
        v_coupon_discount := least(v_coupon_discount, v_eligible);
    end if;

    -- Delivery charge: delivery zone for the district, else the default setting
    select dz.charge into v_delivery
      from public.delivery_zones dz
     where dz.is_active
       and exists (select 1 from unnest(dz.districts) d where lower(d) = lower(trim(p_district)))
     order by dz.charge
     limit 1;
    if v_delivery is null then
        select (value #>> '{}')::numeric into v_delivery from public.site_settings where key = 'default_delivery_charge';
    end if;
    v_delivery := coalesce(v_delivery, 0);

    v_grand := v_after_items - v_coupon_discount + v_delivery;

    update public.orders set
        subtotal = v_subtotal,
        item_discount_total = v_item_discount,
        coupon_code = case when v_coupon.id is not null then v_coupon.code end,
        coupon_discount = v_coupon_discount,
        delivery_charge = v_delivery,
        grand_total = v_grand
    where id = v_order_id;

    if v_coupon.id is not null then
        insert into public.coupon_redemptions (coupon_id, user_id, order_id, discount_amount)
        values (v_coupon.id, p_user_id, v_order_id, v_coupon_discount);
        update public.coupons set used_count = used_count + 1 where id = v_coupon.id;
    end if;

    insert into public.order_status_history (order_id, from_status, to_status, note, changed_by)
    values (v_order_id, null, 'pending', 'Order placed', p_user_id);

    insert into public.payments (order_id, method, provider, status, amount)
    values (v_order_id, p_payment_method, p_payment_method::text, 'pending', v_grand)
    returning id into v_payment_id;
    insert into public.payment_events (payment_id, status, note)
    values (v_payment_id, 'pending', 'Payment created');

    return v_order_id;
end $$;

revoke all on function public.create_order(uuid,text,text,text,text,text,text,text,text,public.payment_method,text,jsonb) from public, anon, authenticated;
grant execute on function public.create_order(uuid,text,text,text,text,text,text,text,text,public.payment_method,text,jsonb) to service_role;

-- =====================================================================
-- Change order status (restocks on cancel/return, keeps history)
-- =====================================================================
create or replace function public._apply_order_status(p_order_id uuid, p_new public.order_status, p_note text, p_actor uuid)
returns void
language plpgsql security definer set search_path = public as $$
declare
    v_old public.order_status;
    v_method public.payment_method;
    v_item record;
    v_new_stock int;
begin
    perform set_config('app.order_rpc', '1', true);

    select status, payment_method into v_old, v_method from public.orders where id = p_order_id for update;
    if not found then
        raise exception 'ORDER_NOT_FOUND';
    end if;
    if v_old = p_new then
        return;
    end if;
    if v_old in ('cancelled', 'refunded') then
        raise exception 'ORDER_FINAL';
    end if;
    if v_old = 'delivered' and p_new not in ('returned', 'refunded') then
        raise exception 'ORDER_ALREADY_DELIVERED';
    end if;

    if p_new in ('cancelled', 'returned') and v_old not in ('cancelled', 'returned') then
        for v_item in
            select variant_id, quantity from public.order_items
             where order_id = p_order_id and variant_id is not null
             order by variant_id
        loop
            update public.product_variants
               set stock_quantity = stock_quantity + v_item.quantity
             where id = v_item.variant_id
            returning stock_quantity into v_new_stock;

            if v_new_stock is not null then
                insert into public.inventory_transactions (variant_id, change_quantity, quantity_after, reason, order_id, created_by)
                values (v_item.variant_id, v_item.quantity, v_new_stock,
                        case when p_new = 'cancelled' then 'cancel_restock'::public.inventory_reason
                             else 'return_restock'::public.inventory_reason end,
                        p_order_id, p_actor);
            end if;
        end loop;
    end if;

    update public.orders set
        status = p_new,
        delivered_at = case when p_new = 'delivered' then now() else delivered_at end,
        cancelled_at = case when p_new = 'cancelled' then now() else cancelled_at end,
        payment_status = case
            when p_new = 'delivered' and v_method = 'cod' and payment_status = 'pending' then 'paid'::public.payment_status
            when p_new = 'cancelled' and payment_status = 'pending' then 'cancelled'::public.payment_status
            when p_new = 'refunded' then 'refunded'::public.payment_status
            else payment_status end
    where id = p_order_id;

    if p_new = 'delivered' and v_method = 'cod' then
        update public.payments set status = 'paid', verified_at = now()
         where order_id = p_order_id and method = 'cod' and status = 'pending';
    end if;

    if p_new = 'delivered' and v_old <> 'delivered' then
        update public.products p set sold_count = p.sold_count + s.qty
          from (select product_id, sum(quantity)::int as qty from public.order_items
                 where order_id = p_order_id and product_id is not null group by product_id) s
         where p.id = s.product_id;
    end if;

    insert into public.order_status_history (order_id, from_status, to_status, note, changed_by)
    values (p_order_id, v_old, p_new, p_note, p_actor);
end $$;
revoke all on function public._apply_order_status(uuid, public.order_status, text, uuid) from public, anon, authenticated;

create or replace function public.admin_update_order_status(p_order_id uuid, p_new public.order_status, p_note text default null)
returns void
language plpgsql security definer set search_path = public as $$
begin
    if not public.is_admin() then
        raise exception 'FORBIDDEN';
    end if;
    perform public._apply_order_status(p_order_id, p_new, p_note, auth.uid());
    perform public.log_admin_action('order_status_changed', 'order', p_order_id::text,
        jsonb_build_object('new_status', p_new, 'note', p_note));
end $$;
revoke all on function public.admin_update_order_status(uuid, public.order_status, text) from public, anon;
grant execute on function public.admin_update_order_status(uuid, public.order_status, text) to authenticated;

-- Customer may cancel their own order while it is pending or confirmed
create or replace function public.cancel_my_order(p_order_id uuid, p_note text default null)
returns void
language plpgsql security definer set search_path = public as $$
declare v_status public.order_status;
begin
    if auth.uid() is null then
        raise exception 'FORBIDDEN';
    end if;
    select status into v_status from public.orders where id = p_order_id and user_id = auth.uid();
    if not found then
        raise exception 'ORDER_NOT_FOUND';
    end if;
    if v_status not in ('pending', 'confirmed') then
        raise exception 'CANCEL_NOT_ALLOWED';
    end if;
    perform public._apply_order_status(p_order_id, 'cancelled', coalesce(p_note, 'Cancelled by customer'), auth.uid());
end $$;
revoke all on function public.cancel_my_order(uuid, text) from public, anon;
grant execute on function public.cancel_my_order(uuid, text) to authenticated;

-- =====================================================================
-- Manual stock adjustment (admin)
-- =====================================================================
create or replace function public.admin_adjust_stock(
    p_variant_id uuid, p_change int, p_reason public.inventory_reason, p_note text default null
) returns int
language plpgsql security definer set search_path = public as $$
declare v_new int;
begin
    if not public.is_admin() then
        raise exception 'FORBIDDEN';
    end if;
    if p_change = 0 then
        raise exception 'NO_CHANGE';
    end if;
    update public.product_variants
       set stock_quantity = stock_quantity + p_change
     where id = p_variant_id
    returning stock_quantity into v_new;
    if not found then
        raise exception 'VARIANT_NOT_FOUND';
    end if;
    insert into public.inventory_transactions (variant_id, change_quantity, quantity_after, reason, note, created_by)
    values (p_variant_id, p_change, v_new, p_reason, p_note, auth.uid());
    perform public.log_admin_action('stock_adjusted', 'variant', p_variant_id::text,
        jsonb_build_object('change', p_change, 'reason', p_reason, 'note', p_note));
    return v_new;
end $$;
revoke all on function public.admin_adjust_stock(uuid, int, public.inventory_reason, text) from public, anon;
grant execute on function public.admin_adjust_stock(uuid, int, public.inventory_reason, text) to authenticated;

-- =====================================================================
-- Guest / customer order tracking by order number + phone (server only)
-- =====================================================================
create or replace function public.track_order(p_order_number text, p_phone text)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_order public.orders%rowtype;
begin
    select * into v_order from public.orders
     where order_number = upper(trim(p_order_number)) and phone = trim(p_phone);
    if not found then
        return null;
    end if;
    return jsonb_build_object(
        'order_number', v_order.order_number,
        'status', v_order.status,
        'payment_status', v_order.payment_status,
        'payment_method', v_order.payment_method,
        'grand_total', v_order.grand_total,
        'courier_name', v_order.courier_name,
        'tracking_id', v_order.tracking_id,
        'placed_at', v_order.placed_at,
        'items', (select coalesce(jsonb_agg(jsonb_build_object(
                    'name_bn', product_name_bn, 'name_en', product_name_en,
                    'options', variant_options, 'quantity', quantity,
                    'line_total', line_total, 'image_url', image_url)), '[]'::jsonb)
                  from public.order_items where order_id = v_order.id),
        'history', (select coalesce(jsonb_agg(jsonb_build_object(
                    'status', to_status, 'at', created_at) order by created_at), '[]'::jsonb)
                    from public.order_status_history where order_id = v_order.id)
    );
end $$;
revoke all on function public.track_order(text, text) from public, anon, authenticated;
grant execute on function public.track_order(text, text) to service_role;

-- =====================================================================
-- ROW LEVEL SECURITY
-- Rule of thumb: visitors read only public data, customers see only
-- their own rows, the Super Admin can manage everything.
-- =====================================================================
do $$
declare t text;
begin
    for t in select unnest(array[
        'profiles','categories','category_translations','products','product_translations',
        'product_variants','product_images','addresses','wishlists','carts','cart_items',
        'coupons','coupon_categories','coupon_products','orders','order_items',
        'order_status_history','coupon_redemptions','payments','payment_events','reviews',
        'banners','banner_translations','homepage_sections','homepage_section_translations',
        'homepage_section_products','site_settings','delivery_zones','newsletter_subscribers',
        'inventory_transactions','admin_audit_logs'
    ]) loop
        execute format('alter table public.%I enable row level security', t);
    end loop;
end $$;

-- Admin can do everything on every table
do $$
declare t text;
begin
    for t in select unnest(array[
        'profiles','categories','category_translations','products','product_translations',
        'product_variants','product_images','addresses','wishlists','carts','cart_items',
        'coupons','coupon_categories','coupon_products','orders','order_items',
        'order_status_history','coupon_redemptions','payments','payment_events','reviews',
        'banners','banner_translations','homepage_sections','homepage_section_translations',
        'homepage_section_products','site_settings','delivery_zones','newsletter_subscribers',
        'inventory_transactions','admin_audit_logs'
    ]) loop
        execute format('drop policy if exists "admin_all" on public.%I', t);
        execute format('create policy "admin_all" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
    end loop;
end $$;

-- profiles: own row
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles for select to authenticated using (id = auth.uid());
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles for update to authenticated
    using (id = auth.uid()) with check (id = auth.uid());

-- Public catalogue
drop policy if exists "categories_public" on public.categories;
create policy "categories_public" on public.categories for select to anon, authenticated using (is_active);
drop policy if exists "category_translations_public" on public.category_translations;
create policy "category_translations_public" on public.category_translations for select to anon, authenticated
    using (exists (select 1 from public.categories c where c.id = category_id and c.is_active));

drop policy if exists "products_public" on public.products;
create policy "products_public" on public.products for select to anon, authenticated using (status = 'active');
drop policy if exists "product_translations_public" on public.product_translations;
create policy "product_translations_public" on public.product_translations for select to anon, authenticated
    using (exists (select 1 from public.products p where p.id = product_id and p.status = 'active'));
drop policy if exists "product_variants_public" on public.product_variants;
create policy "product_variants_public" on public.product_variants for select to anon, authenticated
    using (is_active and exists (select 1 from public.products p where p.id = product_id and p.status = 'active'));
drop policy if exists "product_images_public" on public.product_images;
create policy "product_images_public" on public.product_images for select to anon, authenticated
    using (exists (select 1 from public.products p where p.id = product_id and p.status = 'active'));

-- Customer-owned data
drop policy if exists "addresses_own" on public.addresses;
create policy "addresses_own" on public.addresses for all to authenticated
    using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "wishlists_own" on public.wishlists;
create policy "wishlists_own" on public.wishlists for all to authenticated
    using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "carts_own" on public.carts;
create policy "carts_own" on public.carts for all to authenticated
    using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "cart_items_own" on public.cart_items;
create policy "cart_items_own" on public.cart_items for all to authenticated
    using (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid()))
    with check (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid()));
-- (guest carts are handled by the server with the service key, never by the browser)

-- Orders: customers can only READ their own (creating goes through create_order)
drop policy if exists "orders_own_select" on public.orders;
create policy "orders_own_select" on public.orders for select to authenticated using (user_id = auth.uid());
drop policy if exists "order_items_own_select" on public.order_items;
create policy "order_items_own_select" on public.order_items for select to authenticated
    using (exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()));
drop policy if exists "order_history_own_select" on public.order_status_history;
create policy "order_history_own_select" on public.order_status_history for select to authenticated
    using (exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()));
drop policy if exists "payments_own_select" on public.payments;
create policy "payments_own_select" on public.payments for select to authenticated
    using (exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()));
drop policy if exists "redemptions_own_select" on public.coupon_redemptions;
create policy "redemptions_own_select" on public.coupon_redemptions for select to authenticated
    using (user_id = auth.uid());

-- Reviews: public sees approved; customers write only for products they received
drop policy if exists "reviews_public_approved" on public.reviews;
create policy "reviews_public_approved" on public.reviews for select to anon, authenticated using (status = 'approved');
drop policy if exists "reviews_own_select" on public.reviews;
create policy "reviews_own_select" on public.reviews for select to authenticated using (user_id = auth.uid());
drop policy if exists "reviews_own_insert" on public.reviews;
create policy "reviews_own_insert" on public.reviews for insert to authenticated
    with check (
        user_id = auth.uid() and status = 'pending' and is_verified_purchase = true
        and exists (
            select 1 from public.orders o
            join public.order_items oi on oi.order_id = o.id
            where o.user_id = auth.uid() and o.status = 'delivered'
              and oi.product_id = reviews.product_id
        )
    );
drop policy if exists "reviews_own_update" on public.reviews;
create policy "reviews_own_update" on public.reviews for update to authenticated
    using (user_id = auth.uid() and status = 'pending')
    with check (user_id = auth.uid() and status = 'pending');
drop policy if exists "reviews_own_delete" on public.reviews;
create policy "reviews_own_delete" on public.reviews for delete to authenticated using (user_id = auth.uid());

-- Homepage, settings, delivery: public read of public content
drop policy if exists "banners_public" on public.banners;
create policy "banners_public" on public.banners for select to anon, authenticated
    using (is_active and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at >= now()));
drop policy if exists "banner_translations_public" on public.banner_translations;
create policy "banner_translations_public" on public.banner_translations for select to anon, authenticated
    using (exists (select 1 from public.banners b where b.id = banner_id and b.is_active));
drop policy if exists "homepage_sections_public" on public.homepage_sections;
create policy "homepage_sections_public" on public.homepage_sections for select to anon, authenticated using (is_visible);
drop policy if exists "homepage_section_translations_public" on public.homepage_section_translations;
create policy "homepage_section_translations_public" on public.homepage_section_translations for select to anon, authenticated
    using (exists (select 1 from public.homepage_sections s where s.id = section_id and s.is_visible));
drop policy if exists "homepage_section_products_public" on public.homepage_section_products;
create policy "homepage_section_products_public" on public.homepage_section_products for select to anon, authenticated
    using (exists (select 1 from public.homepage_sections s where s.id = section_id and s.is_visible));
drop policy if exists "site_settings_public" on public.site_settings;
create policy "site_settings_public" on public.site_settings for select to anon, authenticated using (is_public);
drop policy if exists "delivery_zones_public" on public.delivery_zones;
create policy "delivery_zones_public" on public.delivery_zones for select to anon, authenticated using (is_active);

-- Coupons, newsletter, inventory, audit: no public access at all.
-- (Newsletter sign-ups and coupon checks are done by the server with the service key.)
