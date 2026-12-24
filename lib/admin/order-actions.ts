"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export type OrderFormState = { error?: string; ok?: boolean };

const ID = z.string().uuid();
const STATUSES = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled", "returned", "refunded"] as const;

const ERROR_TEXT: Record<string, string> = {
    ORDER_FINAL: "বাতিল বা রিফান্ড হয়ে যাওয়া অর্ডারের অবস্থা আর বদলানো যায় না।",
    ORDER_ALREADY_DELIVERED: "ডেলিভারড অর্ডার শুধু রিটার্ন বা রিফান্ড করা যায়।",
    FORBIDDEN: "এই কাজের অনুমতি নেই।",
    ORDER_NOT_FOUND: "অর্ডারটি পাওয়া যায়নি।",
};

/** Changes the order status through the database function (keeps history, restocks on cancel/return). */
export async function updateOrderStatus(
    _prev: OrderFormState,
    formData: FormData
): Promise<OrderFormState> {
    await requirePermission("orders.update");
    const id = ID.safeParse(formData.get("id"));
    const status = z.enum(STATUSES).safeParse(formData.get("status"));
    const note = String(formData.get("note") ?? "").trim().slice(0, 300);
    if (!id.success || !status.success) return { error: "তথ্য ঠিক নেই।" };

    const supabase = await createClient();
    const { error } = await supabase.rpc("admin_update_order_status", {
        p_order_id: id.data,
        p_new: status.data,
        p_note: note || null,
    });
    if (error) {
        const known = Object.keys(ERROR_TEXT).find((k) => error.message.includes(k));
        return { error: known ? ERROR_TEXT[known] : `অবস্থা বদলানো যায়নি: ${error.message}` };
    }
    redirect(`/admin/orders/${id.data}?updated=1`);
}

/** Courier, tracking id and delivery notes (these never touch the money columns). */
export async function updateDelivery(
    _prev: OrderFormState,
    formData: FormData
): Promise<OrderFormState> {
    const admin = await requirePermission("orders.update");
    const id = ID.safeParse(formData.get("id"));
    if (!id.success) return { error: "তথ্য ঠিক নেই।" };

    const courier = String(formData.get("courier") ?? "").trim().slice(0, 80);
    const tracking = String(formData.get("tracking") ?? "").trim().slice(0, 300);
    const notes = String(formData.get("notes") ?? "").trim().slice(0, 500);

    const supabase = await createClient();
    const { error } = await supabase
        .from("orders")
        .update({
            courier_name: courier || null,
            tracking_id: tracking || null,
            delivery_notes: notes || null,
        })
        .eq("id", id.data);
    if (error) return { error: `সেভ করা যায়নি: ${error.message}` };

    await supabase.from("admin_audit_logs").insert({
        admin_id: admin.userId,
        action: "order_delivery_updated",
        entity_type: "order",
        entity_id: id.data,
        details: { courier, tracking },
    });
    return { ok: true };
}

/** Marks an online (bKash / Nagad) payment as received after you checked it yourself. */
export async function markPaymentPaid(formData: FormData): Promise<void> {
    const admin = await requirePermission("orders.update");
    const id = ID.safeParse(formData.get("id"));
    if (!id.success) return;

    const supabase = await createClient();
    await supabase.from("payments").update({ status: "paid", verified_at: new Date().toISOString() }).eq("order_id", id.data).eq("status", "pending");
    await supabase.from("orders").update({ payment_status: "paid" }).eq("id", id.data);
    await supabase.from("admin_audit_logs").insert({
        admin_id: admin.userId,
        action: "payment_marked_paid",
        entity_type: "order",
        entity_id: id.data,
        details: null,
    });
    redirect(`/admin/orders/${id.data}?updated=1`);
}
