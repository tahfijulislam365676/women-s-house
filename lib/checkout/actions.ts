"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSessionProfile } from "@/lib/auth/session";
import { ORDER_METHOD } from "@/lib/payments/manual";
import { listGateways, startPayment } from "@/lib/payments/gateway";
import { GATEWAYS } from "@/lib/payments/gateway-types";
import { getActiveMethods } from "@/lib/payments/manual-queries";
import { DISTRICT_VALUES } from "./districts";
import { normalizePhone } from "./phone";

export type CheckoutState = { error?: string };

const itemsSchema = z
    .array(
        z.object({
            variantId: z.string().uuid(),
            quantity: z.number().int().min(1).max(100),
        })
    )
    .min(1)
    .max(50);

const KNOWN_DB_ERRORS = [
    "OUT_OF_STOCK",
    "PRODUCT_UNAVAILABLE",
    "VARIANT_NOT_FOUND",
    "EMPTY_CART",
    "BELOW_MIN_ORDER",
    "COUPON_INVALID",
    "COUPON_LIMIT_REACHED",
    "COUPON_LOGIN_REQUIRED",
    "COUPON_MIN_PURCHASE",
    "COUPON_NOT_APPLICABLE",
    "MISSING_DELIVERY_INFO",
];

function field(formData: FormData, key: string): string {
    const value = formData.get(key);
    return typeof value === "string" ? value.trim() : "";
}

/**
 * Places an order. The browser sends ONLY: contact/address, variant ids and quantities.
 * Prices, stock, coupon and delivery charge are all decided by the database function create_order().
 */
export async function placeOrder(
    _prev: CheckoutState,
    formData: FormData
): Promise<CheckoutState> {
    const name = field(formData, "name");
    if (name.length < 2 || name.length > 80) return { error: "name_required" };

    const phone = normalizePhone(field(formData, "phone"));
    if (!phone) return { error: "phone_invalid" };

    const email = field(formData, "email");
    if (email && !z.string().email().safeParse(email).success) return { error: "email_invalid" };

    const district = field(formData, "district");
    if (!DISTRICT_VALUES.has(district)) return { error: "district_invalid" };

    const address = field(formData, "address");
    if (address.length < 8 || address.length > 300) return { error: "address_short" };

    const area = field(formData, "area").slice(0, 100);
    const note = field(formData, "note").slice(0, 300);

    const chosen = field(formData, "paymentMethod");
    const gateway = chosen.startsWith("gw_") ? (await listGateways()).find((g) => `gw_${g.id}` === chosen && g.enabled) : null;
    if (gateway === undefined) return { error: "payment_unavailable" };
    const manual = chosen === "cod" || gateway ? null : (await getActiveMethods()).find((m) => m.id === chosen);
    if (manual === undefined) return { error: "payment_unavailable" };
    const trxId = field(formData, "trxId").toUpperCase();
    const sender = field(formData, "senderNumber").slice(0, 40);
    if (manual && (!/^[A-Z0-9-]{6,40}$/.test(trxId) || sender.length < 4)) return { error: "trx_invalid" };

    const coupon = field(formData, "coupon").toUpperCase();
    if (coupon && !/^[A-Z0-9_-]{2,40}$/.test(coupon)) return { error: "COUPON_INVALID" };

    const idempotencyKey = field(formData, "idempotencyKey");
    if (!z.string().uuid().safeParse(idempotencyKey).success) return { error: "invalid_input" };

    let itemsRaw: unknown = [];
    try {
        itemsRaw = JSON.parse(field(formData, "items"));
    } catch {
        return { error: "invalid_input" };
    }
    const items = itemsSchema.safeParse(itemsRaw);
    if (!items.success) return { error: "EMPTY_CART" };

    const session = await getSessionProfile();
    let admin: ReturnType<typeof createAdminClient>;
    try {
        admin = createAdminClient();
    } catch (error) {
        console.error(error);
        return { error: "generic" };
    }

    if (manual) {
        const used = await admin
            .from("payments")
            .select("id, orders!inner(idempotency_key)")
            .eq("transaction_id", trxId)
            .neq("orders.idempotency_key", idempotencyKey)
            .limit(1);
        if (used.data?.length) return { error: "trx_used" };
    }

    const { data, error } = await admin.rpc("create_order", {
        p_user_id: session?.userId ?? null,
        p_idempotency_key: idempotencyKey,
        p_customer_name: name,
        p_phone: phone,
        p_email: email || null,
        p_district: district,
        p_area: area || null,
        p_address_line: address,
        p_delivery_note: note || null,
        p_payment_method: gateway ? GATEWAYS[gateway.id].method : manual ? ORDER_METHOD[manual.type] : "cod",
        p_coupon_code: coupon || null,
        p_items: items.data.map((i) => ({ variant_id: i.variantId, quantity: i.quantity })),
    });

    if (error || !data) {
        const known = KNOWN_DB_ERRORS.find((k) => error?.message?.includes(k));
        if (!known) console.error("create_order failed", error);
        return { error: known ?? "generic" };
    }

    if (manual) {
        // Stays "pending" until an admin has checked the money arrived.
        const saved = await admin
            .from("payments")
            .update({ provider: manual.type, transaction_id: trxId, provider_reference: sender })
            .eq("order_id", data as string);
        if (saved.error) console.error("saving transaction id failed", saved.error.message);
    }

    const { data: order } = await admin
        .from("orders")
        .select("order_number")
        .eq("id", data as string)
        .single();

    let target = `/order-confirmation?order=${encodeURIComponent(order?.order_number ?? "")}`;
    if (gateway && order) {
        // The amount comes from the database, never from the browser.
        const { data: payment } = await admin.from("payments").select("id, amount, status").eq("order_id", data as string).maybeSingle();
        if (payment && payment.status !== "paid") {
            let payUrl = "";
            try {
                const site = process.env.NEXT_PUBLIC_SITE_URL || "https://womenshouse.shop";
                const started = await startPayment(gateway, { number: order.order_number, amount: Number(payment.amount), name, phone, email, address, city: district }, site);
                const saved = await admin.from("payments").update({ provider: gateway.id, provider_reference: started.reference }).eq("id", payment.id);
                if (saved.error) throw saved.error;
                payUrl = started.url;
            } catch (error) {
                console.error("payment start failed", gateway.id, order.order_number, error);
            }
            target = payUrl || `${target}&payment=failed`;
        }
    }
    redirect(target);
}
