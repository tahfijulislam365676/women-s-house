"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { z } from "zod";
import { requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export type ProductFormState = { error?: string };

const BUCKET = "product-images";
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/avif": "avif",
};
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const optionalMoney = z.number().min(0).max(10_000_000).nullable().optional();

const variantSchema = z.object({
    id: z.string().uuid().nullable().optional(),
    sku: z.string().trim().min(1).max(60),
    size: z.string().trim().max(30).optional().default(""),
    color: z.string().trim().max(30).optional().default(""),
    price: optionalMoney,
    discountPrice: optionalMoney,
    stock: z.number().int().min(0).max(1_000_000).default(0),
    adjust: z.number().int().min(-1_000_000).max(1_000_000).default(0),
    isActive: z.boolean().default(true),
});

const productSchema = z
    .object({
        id: z.string().uuid().nullable(),
        sku: z.string().trim().min(1).max(60).regex(/^[A-Za-z0-9._-]+$/),
        slug: z.string().trim().max(120),
        categoryId: z.string().uuid().nullable(),
        subcategoryId: z.string().uuid().nullable(),
        price: z.number().min(0).max(10_000_000),
        discountPrice: z.number().min(0).max(10_000_000).nullable(),
        status: z.enum(["draft", "active", "archived"]),
        isNewArrival: z.boolean(),
        isFeatured: z.boolean(),
        isOnSale: z.boolean(),
        nameBn: z.string().trim().max(200),
        nameEn: z.string().trim().max(200),
        titleBn: z.string().trim().max(300),
        titleEn: z.string().trim().max(300),
        descBn: z.string().trim().max(5000),
        descEn: z.string().trim().max(5000),
        variants: z.array(variantSchema).min(1).max(60),
        removeImageIds: z.array(z.string().uuid()).max(50),
        primaryImageId: z.string().uuid().nullable(),
    })
    .refine((p) => p.nameBn || p.nameEn, { message: "NAME" })
    .refine((p) => p.discountPrice === null || p.discountPrice < p.price, {
        message: "DISCOUNT",
    });

function text(formData: FormData, key: string): string {
    const v = formData.get(key);
    return typeof v === "string" ? v : "";
}
function numberOrNull(value: string): number | null {
    if (value.trim() === "") return null;
    const n = Number(value);
    return Number.isFinite(n) ? n : NaN;
}
function jsonOr<T>(value: string, fallback: T): T {
    try {
        return JSON.parse(value) as T;
    } catch {
        return fallback;
    }
}
function slugify(value: string): string {
    return value
        .toLowerCase()
        .normalize("NFKD")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 100);
}
function storagePath(url: string): string | null {
    const marker = `/storage/v1/object/public/${BUCKET}/`;
    const i = url.indexOf(marker);
    return i === -1 ? null : decodeURIComponent(url.slice(i + marker.length));
}

function describeError(error: { code?: string; message: string }): string {
    if (error.code === "23505") return "এই SKU বা slug আগে থেকেই আছে। অন্য একটি দিন।";
    if (error.code === "23514") return "দামের মান ঠিক নয় (ছাড়ের দাম অবশ্যই মূল দামের কম হতে হবে)।";
    if (error.code === "42501") return "এই কাজের অনুমতি নেই।";
    return `সেভ করা যায়নি: ${error.message}`;
}

export async function saveProduct(
    _prev: ProductFormState,
    formData: FormData
): Promise<ProductFormState> {
    const admin = await requirePermission(formData.get("id") ? "products.update" : "products.create");
    const supabase = await createClient();

    const parsed = productSchema.safeParse({
        id: text(formData, "id") || null,
        sku: text(formData, "sku"),
        slug: text(formData, "slug"),
        categoryId: text(formData, "categoryId") || null,
        subcategoryId: text(formData, "subcategoryId") || null,
        price: numberOrNull(text(formData, "price")) ?? NaN,
        discountPrice: numberOrNull(text(formData, "discountPrice")),
        status: text(formData, "status"),
        isNewArrival: formData.get("isNewArrival") === "on",
        isFeatured: formData.get("isFeatured") === "on",
        isOnSale: formData.get("isOnSale") === "on",
        nameBn: text(formData, "nameBn"),
        nameEn: text(formData, "nameEn"),
        titleBn: text(formData, "titleBn"),
        titleEn: text(formData, "titleEn"),
        descBn: text(formData, "descBn"),
        descEn: text(formData, "descEn"),
        variants: jsonOr<unknown[]>(text(formData, "variants"), []),
        removeImageIds: jsonOr<unknown[]>(text(formData, "removeImageIds"), []),
        primaryImageId: text(formData, "primaryImageId") || null,
    });

    if (!parsed.success) {
        const issue = parsed.error.issues[0];
        if (issue?.message === "NAME") return { error: "কমপক্ষে একটি ভাষায় পণ্যের নাম দিন।" };
        if (issue?.message === "DISCOUNT") return { error: "ছাড়ের দাম অবশ্যই মূল দামের কম হতে হবে।" };
        const field = issue?.path.join(".") || "ফর্ম";
        return { error: `তথ্য ঠিক নেই: ${field}` };
    }
    const p = parsed.data;

    const slug = p.slug || slugify(p.nameEn) || slugify(p.sku);
    if (!SLUG.test(slug)) {
        return { error: "Slug শুধু ছোট ইংরেজি অক্ষর, সংখ্যা ও হাইফেন দিয়ে হতে হবে (যেমন: red-dress)।" };
    }

    // Validate new image files before touching the database.
    const files = formData
        .getAll("newImages")
        .filter((f): f is File => f instanceof File && f.size > 0);
    for (const file of files) {
        if (!IMAGE_TYPES[file.type]) return { error: `"${file.name}": শুধু JPG, PNG, WebP বা AVIF ছবি দেওয়া যাবে।` };
        if (file.size > MAX_IMAGE_BYTES) return { error: `"${file.name}": ছবি ৫ MB এর বেশি হতে পারবে না।` };
    }

    // 1) Product row
    const row = {
        sku: p.sku,
        slug,
        category_id: p.categoryId,
        subcategory_id: p.subcategoryId,
        price: p.price,
        discount_price: p.discountPrice,
        status: p.status,
        is_new_arrival: p.isNewArrival,
        is_featured: p.isFeatured,
        is_on_sale: p.isOnSale,
    };

    let productId = p.id;
    if (productId) {
        const { error } = await supabase.from("products").update(row).eq("id", productId);
        if (error) return { error: describeError(error) };
    } else {
        const { data, error } = await supabase.from("products").insert(row).select("id").single();
        if (error || !data) return { error: describeError(error ?? { message: "unknown" }) };
        productId = data.id as string;
    }

    // 2) Translations (only languages that have a name)
    const translations = [
        { product_id: productId, locale: "bn", name: p.nameBn, title: p.titleBn || null, description: p.descBn || null },
        { product_id: productId, locale: "en", name: p.nameEn, title: p.titleEn || null, description: p.descEn || null },
    ].filter((t) => t.name);
    {
        const { error } = await supabase
            .from("product_translations")
            .upsert(translations, { onConflict: "product_id,locale" });
        if (error) return { error: describeError(error) };
    }

    // 3) Variants. Stock is only changed through admin_adjust_stock() so history is kept.
    const { data: existing } = await supabase
        .from("product_variants")
        .select("id")
        .eq("product_id", productId);
    const keptIds = new Set(p.variants.map((v) => v.id).filter(Boolean) as string[]);

    for (const v of p.variants) {
        const options: Record<string, string> = {};
        if (v.size) options.size = v.size;
        if (v.color) options.color = v.color;
        const variantRow = {
            product_id: productId,
            sku: v.sku,
            options,
            price: v.price ?? null,
            discount_price: v.discountPrice ?? null,
            is_active: v.isActive,
        };

        if (v.id) {
            const { error } = await supabase.from("product_variants").update(variantRow).eq("id", v.id);
            if (error) return { error: describeError(error) };
            if (v.adjust !== 0) {
                const { error: stockError } = await supabase.rpc("admin_adjust_stock", {
                    p_variant_id: v.id,
                    p_change: v.adjust,
                    p_reason: "manual_adjustment",
                    p_note: "Product form",
                });
                if (stockError) return { error: `স্টক পরিবর্তন করা যায়নি: ${stockError.message}` };
            }
        } else {
            const { data, error } = await supabase
                .from("product_variants")
                .insert({ ...variantRow, stock_quantity: 0 })
                .select("id")
                .single();
            if (error || !data) return { error: describeError(error ?? { message: "unknown" }) };
            if (v.stock > 0) {
                const { error: stockError } = await supabase.rpc("admin_adjust_stock", {
                    p_variant_id: data.id,
                    p_change: v.stock,
                    p_reason: "initial",
                    p_note: "Initial stock",
                });
                if (stockError) return { error: `স্টক বসানো যায়নি: ${stockError.message}` };
            }
        }
    }
    // Variants removed from the form are switched off (never deleted: orders may refer to them).
    const removedVariants = ((existing ?? []) as { id: string }[])
        .map((v) => v.id)
        .filter((id) => !keptIds.has(id));
    if (removedVariants.length) {
        await supabase.from("product_variants").update({ is_active: false }).in("id", removedVariants);
    }

    // 4) Images: remove, upload, primary
    if (p.removeImageIds.length) {
        const { data: toRemove } = await supabase
            .from("product_images")
            .select("id, url")
            .eq("product_id", productId)
            .in("id", p.removeImageIds);
        const paths = ((toRemove ?? []) as { url: string }[])
            .map((i) => storagePath(i.url))
            .filter((x): x is string => Boolean(x));
        if (paths.length) await supabase.storage.from(BUCKET).remove(paths);
        await supabase
            .from("product_images")
            .delete()
            .eq("product_id", productId)
            .in("id", p.removeImageIds);
    }

    if (files.length) {
        const { data: current } = await supabase
            .from("product_images")
            .select("sort_order, is_primary")
            .eq("product_id", productId);
        const rows = (current ?? []) as { sort_order: number; is_primary: boolean }[];
        let nextOrder = rows.reduce((m, r) => Math.max(m, r.sort_order), -1) + 1;
        let hasPrimary = rows.some((r) => r.is_primary);

        for (const file of files) {
            const path = `${productId}/${randomUUID()}.${IMAGE_TYPES[file.type]}`;
            const { error: uploadError } = await supabase.storage
                .from(BUCKET)
                .upload(path, file, { contentType: file.type, upsert: false });
            if (uploadError) return { error: `ছবি আপলোড হয়নি (${file.name}): ${uploadError.message}` };

            const { data: pub } = supabase.storage.from(BUCKET).getPublicUrl(path);
            const { error: rowError } = await supabase.from("product_images").insert({
                product_id: productId,
                url: pub.publicUrl,
                alt_text: p.nameEn || p.nameBn,
                sort_order: nextOrder++,
                is_primary: !hasPrimary,
            });
            if (rowError) return { error: describeError(rowError) };
            hasPrimary = true;
        }
    }

    if (p.primaryImageId) {
        await supabase.from("product_images").update({ is_primary: false }).eq("product_id", productId);
        await supabase
            .from("product_images")
            .update({ is_primary: true })
            .eq("product_id", productId)
            .eq("id", p.primaryImageId);
    }

    await supabase.from("admin_audit_logs").insert({
        admin_id: admin.userId,
        action: p.id ? "product_updated" : "product_created",
        entity_type: "product",
        entity_id: productId,
        details: { sku: p.sku, status: p.status },
    });

    updateTag("catalog");
    redirect(`/admin/products/${productId}?saved=1`);
}

const idSchema = z.string().uuid();

export async function setProductStatus(formData: FormData): Promise<void> {
    const admin = await requirePermission("products.update");
    const id = idSchema.safeParse(formData.get("id"));
    const status = z.enum(["draft", "active", "archived"]).safeParse(formData.get("status"));
    if (!id.success || !status.success) return;

    const supabase = await createClient();
    const { error } = await supabase.from("products").update({ status: status.data }).eq("id", id.data);
    if (error) return;

    await supabase.from("admin_audit_logs").insert({
        admin_id: admin.userId,
        action: "product_status_changed",
        entity_type: "product",
        entity_id: id.data,
        details: { status: status.data },
    });
    updateTag("catalog");
    redirect("/admin/products");
}

export async function deleteProduct(formData: FormData): Promise<void> {
    const admin = await requirePermission("products.delete");
    const id = idSchema.safeParse(formData.get("id"));
    if (!id.success) return;

    const supabase = await createClient();
    const { data: images } = await supabase.from("product_images").select("url").eq("product_id", id.data);
    const paths = ((images ?? []) as { url: string }[])
        .map((i) => storagePath(i.url))
        .filter((x): x is string => Boolean(x));

    const { error } = await supabase.from("products").delete().eq("id", id.data);
    if (error) return;
    if (paths.length) await supabase.storage.from(BUCKET).remove(paths);

    await supabase.from("admin_audit_logs").insert({
        admin_id: admin.userId,
        action: "product_deleted",
        entity_type: "product",
        entity_id: id.data,
        details: null,
    });
    updateTag("catalog");
    redirect("/admin/products");
}

export async function duplicateProduct(formData: FormData): Promise<void> {
    const admin = await requirePermission("products.create");
    const id = idSchema.safeParse(formData.get("id"));
    if (!id.success) return;

    const supabase = await createClient();
    const { data: source } = await supabase
        .from("products")
        .select("*, product_translations(*), product_variants(*)")
        .eq("id", id.data)
        .maybeSingle();
    if (!source) return;

    const suffix = randomUUID().slice(0, 4);
    const { data: copy, error } = await supabase
        .from("products")
        .insert({
            sku: `${source.sku}-COPY-${suffix}`,
            slug: `${source.slug}-copy-${suffix}`,
            category_id: source.category_id,
            subcategory_id: source.subcategory_id,
            price: source.price,
            discount_price: source.discount_price,
            status: "draft",
            is_new_arrival: source.is_new_arrival,
            is_featured: false,
            is_on_sale: source.is_on_sale,
        })
        .select("id")
        .single();
    if (error || !copy) return;

    const translations = (source.product_translations ?? []) as {
        locale: string;
        name: string;
        title: string | null;
        description: string | null;
    }[];
    if (translations.length) {
        await supabase.from("product_translations").insert(
            translations.map((t) => ({
                product_id: copy.id,
                locale: t.locale,
                name: t.name,
                title: t.title,
                description: t.description,
            }))
        );
    }

    const variants = ((source.product_variants ?? []) as {
        sku: string;
        options: Record<string, string>;
        price: number | null;
        discount_price: number | null;
        is_active: boolean;
    }[]).filter((v) => v.is_active);
    if (variants.length) {
        await supabase.from("product_variants").insert(
            variants.map((v) => ({
                product_id: copy.id,
                sku: `${v.sku}-COPY-${suffix}`,
                options: v.options,
                price: v.price,
                discount_price: v.discount_price,
                stock_quantity: 0,
            }))
        );
    }

    await supabase.from("admin_audit_logs").insert({
        admin_id: admin.userId,
        action: "product_duplicated",
        entity_type: "product",
        entity_id: copy.id,
        details: { from: id.data },
    });
    updateTag("catalog");
    redirect(`/admin/products/${copy.id}`);
}
