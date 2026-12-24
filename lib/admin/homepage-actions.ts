"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { z } from "zod";
import { requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export type BannerFormState = { error?: string };

const BUCKET = "banners";
const IMAGE_TYPES: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/avif": "avif",
};
const SECTION_TYPES = ["new_arrivals", "featured", "best_sellers", "special_offers", "discounted", "category", "custom_products"] as const;

const text = (fd: FormData, key: string, max = 300) => {
    const v = fd.get(key);
    return (typeof v === "string" ? v : "").replace(/[<>]/g, "").trim().slice(0, max);
};
const toIso = (value: string): string | null => {
    if (!value) return null;
    const d = new Date(`${value}:00+06:00`); // entered as Bangladesh time
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
};
const validLink = (v: string) => v === "" || (v.startsWith("/") && !v.startsWith("//") && !v.includes("\\")) || /^https:\/\/\S+$/.test(v);
function storagePath(url: string): string | null {
    const marker = `/storage/v1/object/public/${BUCKET}/`;
    const i = url.indexOf(marker);
    return i === -1 ? null : decodeURIComponent(url.slice(i + marker.length));
}

async function upload(supabase: Awaited<ReturnType<typeof createClient>>, file: File): Promise<{ url?: string; error?: string }> {
    if (!IMAGE_TYPES[file.type]) return { error: "শুধু JPG, PNG, WebP বা AVIF ছবি দেওয়া যাবে।" };
    if (file.size > 8 * 1024 * 1024) return { error: "ছবি ৮ MB এর বেশি হতে পারবে না।" };
    const path = `${randomUUID()}.${IMAGE_TYPES[file.type]}`;
    const { error } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type });
    if (error) return { error: `ছবি আপলোড হয়নি: ${error.message}` };
    return { url: supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl };
}

export async function saveBanner(_prev: BannerFormState, formData: FormData): Promise<BannerFormState> {
    const admin = await requirePermission("homepage.manage");
    const supabase = await createClient();

    const id = text(formData, "id");
    if (id && !z.string().uuid().safeParse(id).success) return { error: "তথ্য ঠিক নেই।" };
    const placement = text(formData, "placement") === "promo" ? "promo" : "hero";
    const link = text(formData, "link");
    if (!validLink(link)) return { error: "লিংক অবশ্যই / দিয়ে (যেমন /shop) অথবা https:// দিয়ে শুরু হতে হবে।" };
    const sortOrder = Math.max(0, Math.min(10000, Math.trunc(Number(text(formData, "sortOrder") || "0")) || 0));
    const startsAt = toIso(text(formData, "startsAt"));
    const endsAt = toIso(text(formData, "endsAt"));
    if (startsAt && endsAt && endsAt <= startsAt) return { error: "শেষের সময় শুরুর সময়ের পরে হতে হবে।" };

    const image = formData.get("image");
    const mobile = formData.get("mobileImage");
    const newImage = image instanceof File && image.size > 0 ? image : null;
    const newMobile = mobile instanceof File && mobile.size > 0 ? mobile : null;
    if (!id && !newImage) return { error: "ব্যানারের ছবি দিতে হবে।" };

    let old: { image_url: string; mobile_image_url: string | null } | null = null;
    if (id) {
        const { data } = await supabase.from("banners").select("image_url, mobile_image_url").eq("id", id).maybeSingle();
        old = data;
    }

    const row: Record<string, unknown> = {
        placement,
        link_url: link || null,
        sort_order: sortOrder,
        is_active: formData.get("isActive") === "on",
        starts_at: startsAt,
        ends_at: endsAt,
    };
    const toRemove: string[] = [];

    if (newImage) {
        const up = await upload(supabase, newImage);
        if (up.error) return { error: up.error };
        row.image_url = up.url;
        const p = old ? storagePath(old.image_url) : null;
        if (p) toRemove.push(p);
    }
    if (newMobile) {
        const up = await upload(supabase, newMobile);
        if (up.error) return { error: up.error };
        row.mobile_image_url = up.url;
        const p = old?.mobile_image_url ? storagePath(old.mobile_image_url) : null;
        if (p) toRemove.push(p);
    } else if (formData.get("removeMobile") === "on" && old?.mobile_image_url) {
        row.mobile_image_url = null;
        const p = storagePath(old.mobile_image_url);
        if (p) toRemove.push(p);
    }

    let bannerId = id;
    if (id) {
        const { error } = await supabase.from("banners").update(row).eq("id", id);
        if (error) return { error: `সেভ করা যায়নি: ${error.message}` };
    } else {
        const { data, error } = await supabase.from("banners").insert(row).select("id").single();
        if (error || !data) return { error: `সেভ করা যায়নি: ${error?.message}` };
        bannerId = data.id as string;
    }

    const translations = (["bn", "en"] as const).map((locale) => {
        const cap = locale === "bn" ? "Bn" : "En";
        return {
            banner_id: bannerId,
            locale,
            heading: text(formData, `heading${cap}`, 120) || null,
            description: text(formData, `description${cap}`, 300) || null,
            button_text: text(formData, `button${cap}`, 40) || null,
        };
    });
    const { error: trError } = await supabase.from("banner_translations").upsert(translations, { onConflict: "banner_id,locale" });
    if (trError) return { error: `সেভ করা যায়নি: ${trError.message}` };

    if (toRemove.length) await supabase.storage.from(BUCKET).remove(toRemove);

    await supabase.from("admin_audit_logs").insert({ admin_id: admin.userId, action: id ? "banner_updated" : "banner_created", entity_type: "banner", entity_id: bannerId, details: { placement } });
    updateTag("homepage");
    updateTag("catalog");
    redirect("/admin/homepage?saved=1");
}

export async function deleteBanner(formData: FormData): Promise<void> {
    const admin = await requirePermission("homepage.manage");
    const id = z.string().uuid().safeParse(formData.get("id"));
    if (!id.success) return;

    const supabase = await createClient();
    const { data } = await supabase.from("banners").select("image_url, mobile_image_url").eq("id", id.data).maybeSingle();
    const { error } = await supabase.from("banners").delete().eq("id", id.data);
    if (error) redirect("/admin/homepage?error=failed");

    const paths = [data?.image_url, data?.mobile_image_url].map((u) => (u ? storagePath(u) : null)).filter((p): p is string => Boolean(p));
    if (paths.length) await supabase.storage.from(BUCKET).remove(paths);

    await supabase.from("admin_audit_logs").insert({ admin_id: admin.userId, action: "banner_deleted", entity_type: "banner", entity_id: id.data, details: null });
    updateTag("homepage");
    updateTag("catalog");
    redirect("/admin/homepage?saved=1");
}

/** Create or update a homepage product section (title, order, visibility, product source). */
export async function saveSection(formData: FormData): Promise<void> {
    const admin = await requirePermission("homepage.manage");
    const supabase = await createClient();

    const id = text(formData, "id");
    if (id && !z.string().uuid().safeParse(id).success) redirect("/admin/homepage?error=invalid");

    const titleBn = text(formData, "titleBn", 120);
    const titleEn = text(formData, "titleEn", 120);
    if (!titleBn && !titleEn) redirect("/admin/homepage?error=title");

    const maxItems = Math.max(1, Math.min(24, Math.trunc(Number(text(formData, "maxItems") || "8")) || 8));
    const sortOrder = Math.max(0, Math.min(10000, Math.trunc(Number(text(formData, "sortOrder") || "0")) || 0));
    const isVisible = formData.get("isVisible") === "on";

    let sectionId = id;
    if (id) {
        const { error } = await supabase.from("homepage_sections").update({ max_items: maxItems, sort_order: sortOrder, is_visible: isVisible }).eq("id", id);
        if (error) redirect("/admin/homepage?error=failed");
    } else {
        const type = z.enum(SECTION_TYPES).safeParse(text(formData, "type"));
        const key = text(formData, "sectionKey", 60);
        if (!type.success || !/^[a-z0-9]+(_[a-z0-9]+)*$/.test(key)) redirect("/admin/homepage?error=key");
        const categoryId = z.string().uuid().safeParse(text(formData, "categoryId"));
        if (type.data === "category" && !categoryId.success) redirect("/admin/homepage?error=category");

        const { data, error } = await supabase
            .from("homepage_sections")
            .insert({ section_key: key, section_type: type.data, category_id: type.data === "category" ? categoryId.data : null, max_items: maxItems, sort_order: sortOrder, is_visible: isVisible })
            .select("id")
            .single();
        if (error || !data) redirect(`/admin/homepage?error=${error?.code === "23505" ? "duplicate" : "failed"}`);
        sectionId = data.id as string;
    }

    const translations = [
        { section_id: sectionId, locale: "bn", title: titleBn, subtitle: text(formData, "subtitleBn", 200) || null },
        { section_id: sectionId, locale: "en", title: titleEn, subtitle: text(formData, "subtitleEn", 200) || null },
    ].filter((t) => t.title);
    await supabase.from("homepage_section_translations").upsert(translations, { onConflict: "section_id,locale" });

    // Products picked by hand (SKUs) for custom sections
    if (formData.has("productSkus")) {
        const skus = text(formData, "productSkus", 4000).split(/[\s,]+/).filter(Boolean).slice(0, 24);
        await supabase.from("homepage_section_products").delete().eq("section_id", sectionId);
        if (skus.length) {
            const { data: found } = await supabase.from("products").select("id, sku").in("sku", skus);
            const rows = (found ?? []) as { id: string; sku: string }[];
            const ordered = skus.map((s) => rows.find((r) => r.sku === s)).filter((r): r is { id: string; sku: string } => Boolean(r));
            if (ordered.length) {
                await supabase.from("homepage_section_products").insert(ordered.map((r, i) => ({ section_id: sectionId, product_id: r.id, sort_order: i })));
            }
            if (ordered.length < skus.length) {
                updateTag("homepage");
                updateTag("catalog");
                redirect("/admin/homepage?error=sku");
            }
        }
    }

    await supabase.from("admin_audit_logs").insert({ admin_id: admin.userId, action: id ? "section_updated" : "section_created", entity_type: "homepage_section", entity_id: sectionId, details: null });
    updateTag("homepage");
    updateTag("catalog");
    redirect("/admin/homepage?saved=1");
}

export async function deleteSection(formData: FormData): Promise<void> {
    const admin = await requirePermission("homepage.manage");
    const id = z.string().uuid().safeParse(formData.get("id"));
    if (!id.success) return;

    const supabase = await createClient();
    const { error } = await supabase.from("homepage_sections").delete().eq("id", id.data);
    if (error) redirect("/admin/homepage?error=failed");

    await supabase.from("admin_audit_logs").insert({ admin_id: admin.userId, action: "section_deleted", entity_type: "homepage_section", entity_id: id.data, details: null });
    updateTag("homepage");
    updateTag("catalog");
    redirect("/admin/homepage?saved=1");
}
