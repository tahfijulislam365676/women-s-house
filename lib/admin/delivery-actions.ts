"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { DISTRICT_VALUES } from "@/lib/checkout/districts";

const text = (fd: FormData, key: string) => {
    const v = fd.get(key);
    return typeof v === "string" ? v.trim() : "";
};

/** Default delivery charge and minimum order amount (used by cart and by create_order). */
export async function saveDeliverySettings(formData: FormData): Promise<void> {
    const admin = await requirePermission("settings.manage");
    const charge = z.number().min(0).max(100000).safeParse(Number(text(formData, "charge")));
    const minOrder = z.number().min(0).max(10000000).safeParse(Number(text(formData, "minOrder") || "0"));
    if (!charge.success || !minOrder.success) redirect("/admin/delivery?error=invalid");

    const supabase = await createClient();
    const { error } = await supabase.from("site_settings").upsert(
        [
            { key: "default_delivery_charge", value: charge.data, is_public: true },
            { key: "min_order_amount", value: minOrder.data, is_public: true },
        ],
        { onConflict: "key" }
    );
    if (error) redirect("/admin/delivery?error=failed");

    await supabase.from("admin_audit_logs").insert({
        admin_id: admin.userId,
        action: "delivery_settings_updated",
        entity_type: "settings",
        entity_id: null,
        details: { charge: charge.data, minOrder: minOrder.data },
    });
    redirect("/admin/delivery?saved=1");
}

export async function saveZone(formData: FormData): Promise<void> {
    const admin = await requirePermission("delivery.manage");
    const id = text(formData, "id");
    if (id && !z.string().uuid().safeParse(id).success) redirect("/admin/delivery?error=invalid");

    const nameBn = text(formData, "nameBn");
    const nameEn = text(formData, "nameEn");
    const charge = Number(text(formData, "charge"));
    if (!nameBn || !nameEn || !Number.isFinite(charge) || charge < 0 || charge > 100000) {
        redirect("/admin/delivery?error=invalid");
    }

    // Districts are matched with the English names used at checkout (e.g. Dhaka, Gazipur).
    const districts = text(formData, "districts").split(/[,\n]+/).map((d) => d.trim()).filter(Boolean);
    const unknown = districts.filter((d) => !DISTRICT_VALUES.has(d));
    if (districts.length === 0 || unknown.length) {
        redirect(`/admin/delivery?error=districts&bad=${encodeURIComponent(unknown.join(", "))}`);
    }

    const row = {
        name_bn: nameBn,
        name_en: nameEn,
        districts,
        charge,
        is_active: formData.get("isActive") === "on",
    };

    const supabase = await createClient();
    const { error } = id
        ? await supabase.from("delivery_zones").update(row).eq("id", id)
        : await supabase.from("delivery_zones").insert(row);
    if (error) redirect("/admin/delivery?error=failed");

    await supabase.from("admin_audit_logs").insert({
        admin_id: admin.userId,
        action: id ? "delivery_zone_updated" : "delivery_zone_created",
        entity_type: "delivery_zone",
        entity_id: id || null,
        details: { name: nameEn, charge },
    });
    redirect("/admin/delivery?saved=1");
}

export async function deleteZone(formData: FormData): Promise<void> {
    const admin = await requirePermission("delivery.manage");
    const id = z.string().uuid().safeParse(formData.get("id"));
    if (!id.success) return;

    const supabase = await createClient();
    const { error } = await supabase.from("delivery_zones").delete().eq("id", id.data);
    if (error) redirect("/admin/delivery?error=failed");

    await supabase.from("admin_audit_logs").insert({
        admin_id: admin.userId,
        action: "delivery_zone_deleted",
        entity_type: "delivery_zone",
        entity_id: id.data,
        details: null,
    });
    redirect("/admin/delivery?saved=1");
}
