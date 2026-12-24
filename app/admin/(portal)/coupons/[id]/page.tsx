import { requirePermission } from "@/lib/auth/session";
import { notFound } from "next/navigation";
import { z } from "zod";
import CouponForm from "@/components/admin/coupon-form";
import { getAdminCategories } from "@/lib/admin/queries";
import { createClient } from "@/lib/supabase/server";

/** ISO time -> value for <input type="datetime-local"> in Bangladesh time. */
function toLocalInput(iso: string | null): string {
    if (!iso) return "";
    const shifted = new Date(new Date(iso).getTime() + 6 * 60 * 60 * 1000);
    return shifted.toISOString().slice(0, 16);
}

export default async function EditCouponPage({ params }: { params: Promise<{ id: string }> }) {
    await requirePermission("coupons.manage");
    const { id } = await params;
    if (!z.string().uuid().safeParse(id).success) notFound();

    const supabase = await createClient();
    const [{ data }, all] = await Promise.all([
        supabase
            .from("coupons")
            .select("*, coupon_categories(category_id), coupon_products(products(sku))")
            .eq("id", id)
            .maybeSingle(),
        getAdminCategories(),
    ]);
    if (!data) notFound();

    const products = (data.coupon_products ?? []) as unknown as { products: { sku: string } | null }[];

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold sm:text-3xl">কুপন সম্পাদনা</h1>
            <CouponForm
                categories={all.map((c) => ({ id: c.id, name: c.name, parent: !c.parentId }))}
                coupon={{
                    id: data.id,
                    code: data.code,
                    type: data.discount_type,
                    value: String(data.discount_value),
                    minPurchase: String(data.min_purchase),
                    maxDiscount: data.max_discount === null ? "" : String(data.max_discount),
                    startsAt: toLocalInput(data.starts_at),
                    expiresAt: toLocalInput(data.expires_at),
                    usageLimit: data.usage_limit === null ? "" : String(data.usage_limit),
                    perCustomer: data.per_customer_limit === null ? "" : String(data.per_customer_limit),
                    isActive: data.is_active,
                    categoryIds: ((data.coupon_categories ?? []) as { category_id: string }[]).map((c) => c.category_id),
                    productSkus: products.map((p) => p.products?.sku).filter(Boolean).join("\n"),
                }}
            />
        </div>
    );
}

// Private per-request page.
export const instant = false;
