import { requirePermission } from "@/lib/auth/session";
import { notFound } from "next/navigation";
import { z } from "zod";
import ProductForm, { type AdminProductData } from "@/components/admin/product-form";
import { getAdminCategories } from "@/lib/admin/queries";
import { createClient } from "@/lib/supabase/server";
import type { RawSearchParams } from "@/lib/catalog/params";

type Row = {
    id: string;
    sku: string;
    slug: string;
    category_id: string | null;
    subcategory_id: string | null;
    price: number;
    discount_price: number | null;
    status: "draft" | "active" | "archived";
    is_new_arrival: boolean;
    is_featured: boolean;
    is_on_sale: boolean;
    product_translations: { locale: string; name: string; title: string | null; description: string | null }[];
    product_variants: {
        id: string;
        sku: string;
        options: Record<string, string> | null;
        price: number | null;
        discount_price: number | null;
        stock_quantity: number;
        is_active: boolean;
    }[];
    product_images: { id: string; url: string; is_primary: boolean; sort_order: number }[];
};

export default async function EditProductPage({
    params,
    searchParams,
}: {
    params: Promise<{ id: string }>;
    searchParams: Promise<RawSearchParams>;
}) {
    await requirePermission("products.update");
    const { id } = await params;
    const sp = await searchParams;
    if (!z.string().uuid().safeParse(id).success) notFound();

    const supabase = await createClient();
    const [{ data }, categories] = await Promise.all([
        supabase
            .from("products")
            .select("*, product_translations(*), product_variants(*), product_images(*)")
            .eq("id", id)
            .maybeSingle(),
        getAdminCategories(),
    ]);
    if (!data) notFound();

    const row = data as unknown as Row;
    const tr = (locale: string) => row.product_translations.find((t) => t.locale === locale);

    const product: AdminProductData = {
        id: row.id,
        sku: row.sku,
        slug: row.slug,
        categoryId: row.category_id ?? "",
        subcategoryId: row.subcategory_id ?? "",
        price: String(row.price),
        discountPrice: row.discount_price === null ? "" : String(row.discount_price),
        status: row.status,
        isNewArrival: row.is_new_arrival,
        isFeatured: row.is_featured,
        isOnSale: row.is_on_sale,
        nameBn: tr("bn")?.name ?? "",
        nameEn: tr("en")?.name ?? "",
        titleBn: tr("bn")?.title ?? "",
        titleEn: tr("en")?.title ?? "",
        descBn: tr("bn")?.description ?? "",
        descEn: tr("en")?.description ?? "",
        variants: row.product_variants
            .filter((v) => v.is_active)
            .map((v) => ({
                id: v.id,
                sku: v.sku,
                size: v.options?.size ?? "",
                color: v.options?.color ?? "",
                price: v.price === null ? "" : String(v.price),
                discountPrice: v.discount_price === null ? "" : String(v.discount_price),
                stock: v.stock_quantity,
                adjust: "0",
            })),
        images: [...row.product_images]
            .sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order)
            .map((i) => ({ id: i.id, url: i.url, isPrimary: i.is_primary })),
    };

    const saved = (Array.isArray(sp.saved) ? sp.saved[0] : sp.saved) === "1";

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold sm:text-3xl">পণ্য সম্পাদনা</h1>
            {saved && (
                <p role="status" className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
                    পণ্যটি সেভ হয়েছে।
                </p>
            )}
            <ProductForm categories={categories} product={product} />
        </div>
    );
}

// Private per-request page.
export const instant = false;
