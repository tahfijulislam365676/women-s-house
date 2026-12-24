import { requirePermission } from "@/lib/auth/session";
import CouponForm from "@/components/admin/coupon-form";
import { getAdminCategories } from "@/lib/admin/queries";

export default async function NewCouponPage() {
    await requirePermission("coupons.manage");
    const all = await getAdminCategories();
    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold sm:text-3xl">নতুন কুপন</h1>
            <CouponForm categories={all.map((c) => ({ id: c.id, name: c.name, parent: !c.parentId }))} />
        </div>
    );
}

// Private per-request page.
export const instant = false;
