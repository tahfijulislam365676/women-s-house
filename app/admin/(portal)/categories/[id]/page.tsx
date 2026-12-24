import { requirePermission } from "@/lib/auth/session";
import { notFound } from "next/navigation";
import { z } from "zod";
import CategoryForm from "@/components/admin/category-form";
import { getAdminCategories } from "@/lib/admin/queries";
import { createClient } from "@/lib/supabase/server";

export default async function EditCategoryPage({ params }: { params: Promise<{ id: string }> }) {
    await requirePermission("categories.manage");
    const { id } = await params;
    if (!z.string().uuid().safeParse(id).success) notFound();

    const supabase = await createClient();
    const [{ data }, all] = await Promise.all([
        supabase.from("categories").select("*, category_translations(*)").eq("id", id).maybeSingle(),
        getAdminCategories(),
    ]);
    if (!data) notFound();

    const tr = (locale: string) =>
        (data.category_translations as { locale: string; name: string; description: string | null }[]).find((t) => t.locale === locale);

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold sm:text-3xl">ক্যাটাগরি সম্পাদনা</h1>
            <CategoryForm
                parents={all.filter((c) => !c.parentId).map((c) => ({ id: c.id, name: c.name }))}
                category={{
                    id: data.id,
                    parentId: data.parent_id ?? "",
                    slug: data.slug,
                    nameBn: tr("bn")?.name ?? "",
                    nameEn: tr("en")?.name ?? "",
                    descBn: tr("bn")?.description ?? "",
                    descEn: tr("en")?.description ?? "",
                    sortOrder: data.sort_order,
                    isActive: data.is_active,
                    imageUrl: data.image_url,
                }}
            />
        </div>
    );
}

// Private per-request page.
export const instant = false;
