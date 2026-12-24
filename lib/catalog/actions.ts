"use server";

import { z } from "zod";
import { createPublicClient } from "@/lib/supabase/public";
import { reportError } from "@/lib/supabase/report";
import { mapProduct, PRODUCT_SELECT, type ProductRow } from "./mappers";
import type { CatalogProduct } from "./types";

/** Products for a list of slugs (used by "Recently viewed"). Keeps the order of the list. */
export async function getProductsBySlugs(slugs: string[]): Promise<CatalogProduct[]> {
    const parsed = z.array(z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(120)).max(12).safeParse(slugs);
    if (!parsed.success || parsed.data.length === 0) return [];

    try {
        const supabase = createPublicClient();
        const { data, error } = await supabase.from("products").select(PRODUCT_SELECT).eq("status", "active").in("slug", parsed.data);
        if (error) throw error;
        const bySlug = new Map(((data ?? []) as unknown as ProductRow[]).map((r) => [r.slug, mapProduct(r)]));
        return parsed.data.map((s) => bySlug.get(s)).filter((p): p is CatalogProduct => Boolean(p));
    } catch (error) {
        reportError("getProductsBySlugs", error);
        return [];
    }
}
