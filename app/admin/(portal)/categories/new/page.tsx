import { requirePermission } from "@/lib/auth/session";
import CategoryForm from "@/components/admin/category-form";
import { getAdminCategories } from "@/lib/admin/queries";

export default async function NewCategoryPage() {
    await requirePermission("categories.manage");
    const all = await getAdminCategories();
    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold sm:text-3xl">নতুন ক্যাটাগরি</h1>
            <CategoryForm parents={all.filter((c) => !c.parentId).map((c) => ({ id: c.id, name: c.name }))} />
        </div>
    );
}

// Private per-request page.
export const instant = false;
