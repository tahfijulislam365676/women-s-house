"use server";

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { z } from "zod";
import { requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

const id = z.string().uuid();

/* ---------- Reviews ---------- */
export async function setReviewStatus(formData: FormData): Promise<void> {
    const admin = await requirePermission("reviews.manage");
    const reviewId = id.safeParse(formData.get("id"));
    const status = z.enum(["approved", "rejected", "pending"]).safeParse(formData.get("status"));
    if (!reviewId.success || !status.success) return;

    const supabase = await createClient();
    const { error } = await supabase.from("reviews").update({ status: status.data }).eq("id", reviewId.data);
    if (error) redirect("/admin/reviews?error=1");

    await supabase.from("admin_audit_logs").insert({ admin_id: admin.userId, action: "review_status_changed", entity_type: "review", entity_id: reviewId.data, details: { status: status.data } });
    updateTag("reviews");
    updateTag("catalog");
    redirect("/admin/reviews?saved=1");
}

export async function deleteReview(formData: FormData): Promise<void> {
    const admin = await requirePermission("reviews.manage");
    const reviewId = id.safeParse(formData.get("id"));
    if (!reviewId.success) return;

    const supabase = await createClient();
    const { error } = await supabase.from("reviews").delete().eq("id", reviewId.data);
    if (error) redirect("/admin/reviews?error=1");

    await supabase.from("admin_audit_logs").insert({ admin_id: admin.userId, action: "review_deleted", entity_type: "review", entity_id: reviewId.data, details: null });
    updateTag("reviews");
    updateTag("catalog");
    redirect("/admin/reviews?saved=1");
}

/* ---------- Customers ---------- */
export async function setCustomerActive(formData: FormData): Promise<void> {
    const admin = await requirePermission("customers.update");
    const userId = id.safeParse(formData.get("id"));
    if (!userId.success) return;
    const active = formData.get("active") === "1";

    const supabase = await createClient();
    // Only customers: an admin account cannot be switched off from here.
    const { error } = await supabase.from("profiles").update({ is_active: active }).eq("id", userId.data).eq("role", "customer");
    if (error) redirect(`/admin/customers/${userId.data}?error=1`);

    await supabase.from("admin_audit_logs").insert({ admin_id: admin.userId, action: active ? "customer_activated" : "customer_deactivated", entity_type: "customer", entity_id: userId.data, details: null });
    redirect(`/admin/customers/${userId.data}?saved=1`);
}

/* ---------- Newsletter ---------- */
export async function setSubscriberActive(formData: FormData): Promise<void> {
    const admin = await requirePermission("newsletter.manage");
    const subId = id.safeParse(formData.get("id"));
    if (!subId.success) return;
    const active = formData.get("active") === "1";

    const supabase = await createClient();
    await supabase
        .from("newsletter_subscribers")
        .update({ is_active: active, unsubscribed_at: active ? null : new Date().toISOString() })
        .eq("id", subId.data);

    await supabase.from("admin_audit_logs").insert({ admin_id: admin.userId, action: active ? "subscriber_resubscribed" : "subscriber_unsubscribed", entity_type: "newsletter", entity_id: subId.data, details: null });
    redirect("/admin/newsletter?saved=1");
}

/* ---------- Inventory ---------- */
export async function adjustStockBySku(formData: FormData): Promise<void> {
    await requirePermission("inventory.update");
    const parsed = z
        .object({
            sku: z.string().trim().min(1).max(80),
            change: z.coerce.number().int().min(-1_000_000).max(1_000_000).refine((n) => n !== 0),
            reason: z.enum(["purchase", "manual_adjustment", "damage", "correction"]),
            note: z.string().trim().max(200),
        })
        .safeParse({
            sku: formData.get("sku"),
            change: formData.get("change"),
            reason: formData.get("reason"),
            note: String(formData.get("note") ?? "").replace(/[<>]/g, ""),
        });
    if (!parsed.success) redirect("/admin/inventory?error=invalid");

    const supabase = await createClient();
    const { data: variant } = await supabase.from("product_variants").select("id").eq("sku", parsed.data.sku).maybeSingle();
    if (!variant) redirect("/admin/inventory?error=sku");

    const { error } = await supabase.rpc("admin_adjust_stock", {
        p_variant_id: variant.id,
        p_change: parsed.data.change,
        p_reason: parsed.data.reason,
        p_note: parsed.data.note || null,
    });
    if (error) redirect(`/admin/inventory?error=${error.message.includes("check") || error.code === "23514" ? "negative" : "failed"}`);

    updateTag("catalog");
    redirect("/admin/inventory?saved=1");
}
