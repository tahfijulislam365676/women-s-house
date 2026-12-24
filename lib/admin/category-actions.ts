"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { z } from "zod";
import { requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export type CategoryFormState = { error?: string };

const BUCKET = "category-images";
const IMAGE_TYPES: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/avif": "avif",
};
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const schema = z.object({
    id: z.string().uuid().nullable(),
    parentId: z.string().uuid().nullable(),
    slug: z.string().trim().min(1).max(80),
    nameBn: z.string().trim().max(120),
    nameEn: z.string().trim().max(120),
    descBn: z.string().trim().max(1000),
    descEn: z.string().trim().max(1000),
    sortOrder: z.number().int().min(0).max(10000),
    isActive: z.boolean(),
});

const text = (fd: FormData, key: string) => {
    const v = fd.get(key);
    return typeof v === "string" ? v : "";
};
function storagePath(url: string): string | null {
    const marker = `/storage/v1/object/public/${BUCKET}/`;
    const i = url.indexOf(marker);
    return i === -1 ? null : decodeURIComponent(url.slice(i + marker.length));
}

export async function saveCategory(
    _prev: CategoryFormState,
    formData: FormData
): Promise<CategoryFormState> {
    const admin = await requirePermission("categories.manage");
    const supabase = await createClient();

    const parsed = schema.safeParse({
        id: text(formData, "id") || null,
        parentId: text(formData, "parentId") || null,
        slug: text(formData, "slug"),
        nameBn: text(formData, "nameBn"),
        nameEn: text(formData, "nameEn"),
        descBn: text(formData, "descBn"),
        descEn: text(formData, "descEn"),
        sortOrder: Number(text(formData, "sortOrder") || "0"),
        isActive: formData.get("isActive") === "on",
    });
    if (!parsed.success) return { error: `তথ্য ঠিক নেই: ${parsed.error.issues[0]?.path.join(".") ?? ""}` };
    const c = parsed.data;

    if (!c.nameBn && !c.nameEn) return { error: "কমপক্ষে একটি ভাষায় নাম দিন।" };
    if (!SLUG.test(c.slug)) return { error: "Slug শুধু ছোট ইংরেজি অক্ষর, সংখ্যা ও হাইফেন দিয়ে হতে হবে (যেমন: three-piece)।" };
    if (c.id && c.parentId === c.id) return { error: "ক্যাটাগরি নিজেই নিজের প্যারেন্ট হতে পারে না।" };

    // Only two levels: a category and its subcategories.
    if (c.parentId) {
        const { data: parent } = await supabase.from("categories").select("parent_id").eq("id", c.parentId).maybeSingle();
        if (!parent) return { error: "প্যারেন্ট ক্যাটাগরি পাওয়া যায়নি।" };
        if (parent.parent_id) return { error: "সাবক্যাটাগরির নিচে আর সাবক্যাটাগরি করা যায় না।" };
        if (c.id) {
            const { count } = await supabase.from("categories").select("id", { count: "exact", head: true }).eq("parent_id", c.id);
            if ((count ?? 0) > 0) return { error: "এই ক্যাটাগরির সাবক্যাটাগরি আছে, তাই এটাকে অন্যের সাবক্যাটাগরি করা যাবে না।" };
        }
    }

    const file = formData.get("image");
    const image = file instanceof File && file.size > 0 ? file : null;
    if (image) {
        if (!IMAGE_TYPES[image.type]) return { error: "শুধু JPG, PNG, WebP বা AVIF ছবি দেওয়া যাবে।" };
        if (image.size > 5 * 1024 * 1024) return { error: "ছবি ৫ MB এর বেশি হতে পারবে না।" };
    }

    const row = { parent_id: c.parentId, slug: c.slug, sort_order: c.sortOrder, is_active: c.isActive };
    let id = c.id;
    let oldImage: string | null = null;

    if (id) {
        const { data: current } = await supabase.from("categories").select("image_url").eq("id", id).maybeSingle();
        oldImage = current?.image_url ?? null;
        const { error } = await supabase.from("categories").update(row).eq("id", id);
        if (error) return { error: error.code === "23505" ? "এই slug আগে থেকেই আছে।" : `সেভ করা যায়নি: ${error.message}` };
    } else {
        const { data, error } = await supabase.from("categories").insert(row).select("id").single();
        if (error || !data) return { error: error?.code === "23505" ? "এই slug আগে থেকেই আছে।" : `সেভ করা যায়নি: ${error?.message}` };
        id = data.id as string;
    }

    const translations = [
        { category_id: id, locale: "bn", name: c.nameBn, description: c.descBn || null },
        { category_id: id, locale: "en", name: c.nameEn, description: c.descEn || null },
    ].filter((t) => t.name);
    const { error: trError } = await supabase.from("category_translations").upsert(translations, { onConflict: "category_id,locale" });
    if (trError) return { error: `সেভ করা যায়নি: ${trError.message}` };

    const removeImage = formData.get("removeImage") === "on";
    if (image) {
        const path = `${id}/${randomUUID()}.${IMAGE_TYPES[image.type]}`;
        const { error: upError } = await supabase.storage.from(BUCKET).upload(path, image, { contentType: image.type });
        if (upError) return { error: `ছবি আপলোড হয়নি: ${upError.message}` };
        const { data: pub } = supabase.storage.from(BUCKET).getPublicUrl(path);
        await supabase.from("categories").update({ image_url: pub.publicUrl }).eq("id", id);
        const old = oldImage ? storagePath(oldImage) : null;
        if (old) await supabase.storage.from(BUCKET).remove([old]);
    } else if (removeImage && oldImage) {
        await supabase.from("categories").update({ image_url: null }).eq("id", id);
        const old = storagePath(oldImage);
        if (old) await supabase.storage.from(BUCKET).remove([old]);
    }

    await supabase.from("admin_audit_logs").insert({
        admin_id: admin.userId,
        action: c.id ? "category_updated" : "category_created",
        entity_type: "category",
        entity_id: id,
        details: { slug: c.slug },
    });
    updateTag("catalog");
    redirect("/admin/categories?saved=1");
}

export async function deleteCategory(formData: FormData): Promise<void> {
    const admin = await requirePermission("categories.manage");
    const id = z.string().uuid().safeParse(formData.get("id"));
    if (!id.success) return;

    const supabase = await createClient();
    const [{ count: children }, { count: products }] = await Promise.all([
        supabase.from("categories").select("id", { count: "exact", head: true }).eq("parent_id", id.data),
        supabase.from("products").select("id", { count: "exact", head: true }).or(`category_id.eq.${id.data},subcategory_id.eq.${id.data}`),
    ]);
    if ((children ?? 0) > 0) redirect("/admin/categories?error=children");
    if ((products ?? 0) > 0) redirect("/admin/categories?error=products");

    const { data: current } = await supabase.from("categories").select("image_url").eq("id", id.data).maybeSingle();
    const { error } = await supabase.from("categories").delete().eq("id", id.data);
    if (error) redirect("/admin/categories?error=failed");

    const old = current?.image_url ? storagePath(current.image_url) : null;
    if (old) await supabase.storage.from(BUCKET).remove([old]);

    await supabase.from("admin_audit_logs").insert({
        admin_id: admin.userId,
        action: "category_deleted",
        entity_type: "category",
        entity_id: id.data,
        details: null,
    });
    updateTag("catalog");
    redirect("/admin/categories?saved=1");
}
