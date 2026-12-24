import { requirePermission } from "@/lib/auth/session";
import ProductForm from "@/components/admin/product-form";
import { getAdminCategories } from "@/lib/admin/queries";

export default async function NewProductPage() {
    await requirePermission("products.create");
    const categories = await getAdminCategories();

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold sm:text-3xl">নতুন পণ্য</h1>
            <ProductForm categories={categories} />
        </div>
    );
}

// Private per-request page.
export const instant = false;
