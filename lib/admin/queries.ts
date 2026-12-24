import { createClient } from "@/lib/supabase/server";

export type AdminCategory = { id: string; parentId: string | null; name: string };

/** Categories for the admin dropdowns (Bangla name, English as fallback). */
export async function getAdminCategories(): Promise<AdminCategory[]> {
    const supabase = await createClient();
    const { data } = await supabase
        .from("categories")
        .select("id, parent_id, sort_order, category_translations(locale, name)")
        .order("sort_order");

    return ((data ?? []) as unknown as {
        id: string;
        parent_id: string | null;
        category_translations: { locale: string; name: string }[];
    }[]).map((c) => ({
        id: c.id,
        parentId: c.parent_id,
        name:
            c.category_translations.find((t) => t.locale === "bn")?.name ??
            c.category_translations[0]?.name ??
            "—",
    }));
}
