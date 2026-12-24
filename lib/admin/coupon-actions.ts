"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export type CouponFormState = { error?: string };

const text = (fd: FormData, key: string) => {
    const v = fd.get(key);
    return typeof v === "string" ? v.trim() : "";
};
const numOrNull = (v: string): number | null => (v === "" ? null : Number(v));

/** datetime-local has no time zone: treat it as Bangladesh time (UTC+6). */
function toIso(value: string): string | null {
    if (!value) return null;
    const date = new Date(`${value}:00+06:00`);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

const schema = z.object({
    id: z.string().uuid().nullable(),
    code: z.string().min(2).max(40).regex(/^[A-Z0-9_-]+$/),
    type: z.enum(["percentage", "fixed"]),
    value: z.number().positive().max(10_000_000),
    minPurchase: z.number().min(0).max(10_000_000),
    maxDiscount: z.number().positive().max(10_000_000).nullable(),
    usageLimit: z.number().int().positive().max(10_000_000).nullable(),
    perCustomer: z.number().int().positive().max(1000).nullable(),
    isActive: z.boolean(),
});

export async function saveCoupon(_prev: CouponFormState, formData: FormData): Promise<CouponFormState> {
    const admin = await requirePermission("coupons.manage");
    const supabase = await createClient();

    const parsed = schema.safeParse({
        id: text(formData, "id") || null,
        code: text(formData, "code").toUpperCase(),
        type: text(formData, "type"),
        value: Number(text(formData, "value")),
        minPurchase: Number(text(formData, "minPurchase") || "0"),
        maxDiscount: numOrNull(text(formData, "maxDiscount")),
        usageLimit: numOrNull(text(formData, "usageLimit")),
        perCustomer: numOrNull(text(formData, "perCustomer")),
        isActive: formData.get("isActive") === "on",
    });
    if (!parsed.success) {
        const field = parsed.error.issues[0]?.path.join(".");
        return { error: `তথ্য ঠিক নেই: ${field === "code" ? "কুপন কোড (শুধু ইংরেজি বড় অক্ষর, সংখ্যা, - _)" : field}` };
    }
    const c = parsed.data;
    if (c.type === "percentage" && c.value > 100) return { error: "শতাংশ ছাড় ১০০ এর বেশি হতে পারে না।" };

    const startsAt = toIso(text(formData, "startsAt"));
    const expiresAt = toIso(text(formData, "expiresAt"));
    if (startsAt && expiresAt && expiresAt <= startsAt) return { error: "শেষের সময় শুরুর সময়ের পরে হতে হবে।" };

    // Product restriction is entered as SKUs (one per line or comma separated).
    const skus = text(formData, "productSkus").split(/[\s,]+/).map((s) => s.trim()).filter(Boolean).slice(0, 100);
    let productIds: string[] = [];
    if (skus.length) {
        const { data: found } = await supabase.from("products").select("id, sku").in("sku", skus);
        const rows = (found ?? []) as { id: string; sku: string }[];
        const missing = skus.filter((s) => !rows.some((r) => r.sku === s));
        if (missing.length) return { error: `এই SKU-র পণ্য পাওয়া যায়নি: ${missing.join(", ")}` };
        productIds = rows.map((r) => r.id);
    }
    const categoryIds = formData.getAll("categoryIds").filter((v): v is string => typeof v === "string" && z.string().uuid().safeParse(v).success);

    const row = {
        code: c.code,
        discount_type: c.type,
        discount_value: c.value,
        min_purchase: c.minPurchase,
        max_discount: c.maxDiscount,
        starts_at: startsAt,
        expires_at: expiresAt,
        usage_limit: c.usageLimit,
        per_customer_limit: c.perCustomer,
        is_active: c.isActive,
    };

    let id = c.id;
    if (id) {
        const { error } = await supabase.from("coupons").update(row).eq("id", id);
        if (error) return { error: error.code === "23505" ? "এই কুপন কোড আগে থেকেই আছে।" : `সেভ করা যায়নি: ${error.message}` };
    } else {
        const { data, error } = await supabase.from("coupons").insert(row).select("id").single();
        if (error || !data) return { error: error?.code === "23505" ? "এই কুপন কোড আগে থেকেই আছে।" : `সেভ করা যায়নি: ${error?.message}` };
        id = data.id as string;
    }

    await supabase.from("coupon_categories").delete().eq("coupon_id", id);
    await supabase.from("coupon_products").delete().eq("coupon_id", id);
    if (categoryIds.length) await supabase.from("coupon_categories").insert(categoryIds.map((category_id) => ({ coupon_id: id, category_id })));
    if (productIds.length) await supabase.from("coupon_products").insert(productIds.map((product_id) => ({ coupon_id: id, product_id })));

    await supabase.from("admin_audit_logs").insert({
        admin_id: admin.userId,
        action: c.id ? "coupon_updated" : "coupon_created",
        entity_type: "coupon",
        entity_id: id,
        details: { code: c.code },
    });
    redirect("/admin/coupons?saved=1");
}

export async function deleteCoupon(formData: FormData): Promise<void> {
    const admin = await requirePermission("coupons.manage");
    const id = z.string().uuid().safeParse(formData.get("id"));
    if (!id.success) return;

    const supabase = await createClient();
    const { error } = await supabase.from("coupons").delete().eq("id", id.data);
    // 23503 = the coupon was already used in an order, so it must stay for the records.
    if (error) redirect(`/admin/coupons?error=${error.code === "23503" ? "used" : "failed"}`);

    await supabase.from("admin_audit_logs").insert({
        admin_id: admin.userId,
        action: "coupon_deleted",
        entity_type: "coupon",
        entity_id: id.data,
        details: null,
    });
    redirect("/admin/coupons?saved=1");
}
