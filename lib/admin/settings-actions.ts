"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { z } from "zod";
import { requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export type SettingsFormState = { error?: string };

const BUCKET = "brand-assets";
const IMAGE_TYPES: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/x-icon": "ico",
    "image/vnd.microsoft.icon": "ico",
};

/** Settings are plain text only: angle brackets are removed so no HTML or script can be stored. */
const clean = (value: FormDataEntryValue | null, max: number): string =>
    (typeof value === "string" ? value : "").replace(/[<>]/g, "").trim().slice(0, max);

const url = (value: string): string | null =>
    value === "" ? "" : /^https:\/\/[^\s]+$/.test(value) ? value : null;

function storagePath(publicUrl: string): string | null {
    const marker = `/storage/v1/object/public/${BUCKET}/`;
    const i = publicUrl.indexOf(marker);
    return i === -1 ? null : decodeURIComponent(publicUrl.slice(i + marker.length));
}

export async function saveSettings(_prev: SettingsFormState, formData: FormData): Promise<SettingsFormState> {
    const admin = await requirePermission("settings.manage");
    const supabase = await createClient();

    const email = clean(formData.get("contactEmail"), 120);
    if (email && !z.string().email().safeParse(email).success) return { error: "ইমেইল ঠিকানা সঠিক নয়।" };

    const tiktok = url(clean(formData.get("tiktok"), 300));
    const facebook = url(clean(formData.get("facebook"), 300));
    const instagram = url(clean(formData.get("instagram"), 300));
    const youtube = url(clean(formData.get("youtube"), 300));
    if (facebook === null || instagram === null || youtube === null || tiktok === null) {
        return { error: "সামাজিক মাধ্যমের লিংক অবশ্যই https:// দিয়ে শুরু হতে হবে।" };
    }

    const pair = (bn: string, en: string, max: number) => ({ bn: clean(formData.get(bn), max), en: clean(formData.get(en), max) });

    const rows: { key: string; value: unknown; is_public: boolean }[] = [
        { key: "site_name", value: clean(formData.get("siteName"), 80) || "Women's House", is_public: true },
        { key: "contact_email", value: email, is_public: true },
        { key: "contact_phone", value: clean(formData.get("contactPhone"), 30), is_public: true },
        { key: "business_address", value: pair("addressBn", "addressEn", 300), is_public: true },
        { key: "social_links", value: { facebook, instagram, youtube, tiktok }, is_public: true },
        {
            key: "announcement_bar",
            value: { enabled: formData.get("announcementEnabled") === "on", ...pair("announcementBn", "announcementEn", 200) },
            is_public: true,
        },
        { key: "maintenance_mode", value: formData.get("maintenance") === "on", is_public: true },
        { key: "footer_about", value: pair("footerBn", "footerEn", 400), is_public: true },
        { key: "page_about", value: pair("aboutBn", "aboutEn", 8000), is_public: true },
        { key: "page_contact", value: pair("contactPageBn", "contactPageEn", 4000), is_public: true },
        { key: "page_faq", value: pair("faqBn", "faqEn", 8000), is_public: true },
        { key: "page_privacy", value: pair("privacyBn", "privacyEn", 12000), is_public: true },
        { key: "page_terms", value: pair("termsBn", "termsEn", 12000), is_public: true },
        { key: "page_shipping", value: pair("shippingBn", "shippingEn", 8000), is_public: true },
        { key: "page_returns", value: pair("returnsBn", "returnsEn", 8000), is_public: true },
    ];

    // Logo / favicon uploads
    const { data: current } = await supabase.from("site_settings").select("key, value").in("key", ["logo_url", "favicon_url"]);
    const existing = new Map(((current ?? []) as { key: string; value: unknown }[]).map((r) => [r.key, typeof r.value === "string" ? r.value : ""]));

    for (const [field, key, folder] of [["logo", "logo_url", "logo"], ["favicon", "favicon_url", "favicon"]] as const) {
        const file = formData.get(field);
        const old = existing.get(key) ?? "";
        if (file instanceof File && file.size > 0) {
            if (!IMAGE_TYPES[file.type]) return { error: "লোগো/ফেভিকনে শুধু JPG, PNG, WebP (ফেভিকনে ICO-ও) চলবে।" };
            if (file.size > 2 * 1024 * 1024) return { error: "লোগো/ফেভিকন ২ MB এর বেশি হতে পারবে না।" };
            const path = `${folder}/${randomUUID()}.${IMAGE_TYPES[file.type]}`;
            const { error } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type });
            if (error) return { error: `আপলোড হয়নি: ${error.message}` };
            const { data: pub } = supabase.storage.from(BUCKET).getPublicUrl(path);
            rows.push({ key, value: pub.publicUrl, is_public: true });
            const oldPath = old ? storagePath(old) : null;
            if (oldPath) await supabase.storage.from(BUCKET).remove([oldPath]);
        } else if (formData.get(`remove_${field}`) === "on" && old) {
            rows.push({ key, value: "", is_public: true });
            const oldPath = storagePath(old);
            if (oldPath) await supabase.storage.from(BUCKET).remove([oldPath]);
        }
    }

    const { error } = await supabase.from("site_settings").upsert(rows, { onConflict: "key" });
    if (error) return { error: `সেভ করা যায়নি: ${error.message}` };

    await supabase.from("admin_audit_logs").insert({
        admin_id: admin.userId,
        action: "settings_updated",
        entity_type: "settings",
        entity_id: null,
        details: { maintenance: formData.get("maintenance") === "on" },
    });
    updateTag("settings");
    redirect("/admin/settings?saved=1");
}
