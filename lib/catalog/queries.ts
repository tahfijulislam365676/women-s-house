import { cacheLife, cacheTag } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createPublicClient } from "@/lib/supabase/public";
import { reportError } from "@/lib/supabase/report";
import {
    mapCategory,
    mapProduct,
    PRODUCT_SELECT,
    type CategoryRow,
    type ProductRow,
} from "./mappers";
import type {
    CatalogProduct,
    CategoryNode,
    FilterOptions,
    HomeSection,
    ListParams,
    ListResult,
    Localized,
} from "./types";

export const PAGE_SIZE = 12;

const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/* ------------------------------------------------------------------ */
/* Categories                                                          */
/* ------------------------------------------------------------------ */

export async function getCategoryTree(): Promise<CategoryNode[]> {
    "use cache";
    cacheLife("minutes");
    cacheTag("catalog", "categories");

    try {
        const supabase = createPublicClient();
        const { data, error } = await supabase
            .from("categories")
            .select(
                "id, parent_id, slug, image_url, category_translations(locale, name, description)"
            )
            .eq("is_active", true)
            .order("sort_order");

        if (error) throw error;
        return ((data ?? []) as unknown as CategoryRow[]).map(mapCategory);
    } catch (error) {
        reportError("getCategoryTree", error);
        return [];
    }
}

/** The category with this slug plus all of its subcategories. */
function categoryAndChildrenIds(tree: CategoryNode[], slug: string): string[] {
    const root = tree.find((c) => c.slug === slug);
    if (!root) return [];
    return [
        root.id,
        ...tree.filter((c) => c.parentId === root.id).map((c) => c.id),
    ];
}

/* ------------------------------------------------------------------ */
/* Product list (shop, search, new arrivals, sale)                     */
/* ------------------------------------------------------------------ */

async function searchProductIds(
    supabase: SupabaseClient,
    q: string,
    tree: CategoryNode[]
): Promise<string[]> {
    const term = q
        .replace(/[,()%*\\"]/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 60);
    if (!term) return [];

    const pattern = `"%${term}%"`;
    const lower = term.toLowerCase();

    const matchedCategoryIds = tree
        .filter(
            (c) =>
                c.name.bn.toLowerCase().includes(lower) ||
                c.name.en.toLowerCase().includes(lower)
        )
        .flatMap((c) => [
            c.id,
            ...tree.filter((child) => child.parentId === c.id).map((x) => x.id),
        ]);

    const [byName, bySku, byCategory] = await Promise.all([
        supabase
            .from("product_translations")
            .select("product_id")
            .or(`name.ilike.${pattern},title.ilike.${pattern}`)
            .limit(500),
        supabase
            .from("products")
            .select("id")
            .eq("status", "active")
            .ilike("sku", `%${term}%`)
            .limit(500),
        matchedCategoryIds.length
            ? supabase
                  .from("products")
                  .select("id")
                  .eq("status", "active")
                  .or(
                      `category_id.in.(${matchedCategoryIds.join(",")}),subcategory_id.in.(${matchedCategoryIds.join(",")})`
                  )
                  .limit(500)
            : Promise.resolve({ data: [], error: null }),
    ]);

    for (const result of [byName, bySku, byCategory]) {
        if (result.error) throw result.error;
    }

    const ids = new Set<string>();
    (byName.data ?? []).forEach((r: { product_id: string }) =>
        ids.add(r.product_id)
    );
    (bySku.data ?? []).forEach((r: { id: string }) => ids.add(r.id));
    (byCategory.data ?? []).forEach((r: { id: string }) => ids.add(r.id));
    return [...ids];
}

export async function listProducts(params: ListParams): Promise<ListResult> {
    "use cache";
    cacheLife("minutes");
    cacheTag("catalog", "products");

    const page = Math.max(1, params.page ?? 1);
    const empty: ListResult = { products: [], total: 0, page, pageSize: PAGE_SIZE };

    try {
        const supabase = createPublicClient();
        const tree = await getCategoryTree();

        // Product ids allowed by the filters that live in other tables.
        // (Fine for a small/medium catalogue; very large catalogues should move this into a database function.)
        const restriction: { ids: string[] | null } = { ids: null };
        const restrictTo = (next: string[]) => {
            restriction.ids = restriction.ids
                ? restriction.ids.filter((id) => next.includes(id))
                : next;
        };

        let categoryIds: string[] | null = null;
        if (params.category) {
            categoryIds = categoryAndChildrenIds(tree, params.category);
            if (categoryIds.length === 0) return empty;
        }

        if (params.sizes?.length || params.colors?.length || params.inStock) {
            let variantQuery = supabase
                .from("product_variants")
                .select("product_id")
                .eq("is_active", true)
                .limit(5000);
            if (params.sizes?.length) {
                variantQuery = variantQuery.in("options->>size", params.sizes);
            }
            if (params.colors?.length) {
                variantQuery = variantQuery.in("options->>color", params.colors);
            }
            if (params.inStock) {
                variantQuery = variantQuery.gt("stock_quantity", 0);
            }
            const { data, error } = await variantQuery;
            if (error) throw error;
            restrictTo([
                ...new Set(
                    (data ?? []).map((r: { product_id: string }) => r.product_id)
                ),
            ]);
        }

        if (params.q) {
            restrictTo(await searchProductIds(supabase, params.q, tree));
        }

        if (restriction.ids && restriction.ids.length === 0) return empty;

        let query = supabase
            .from("products")
            .select(PRODUCT_SELECT, { count: "exact" })
            .eq("status", "active");

        if (categoryIds) {
            const list = categoryIds.join(",");
            query = query.or(
                `category_id.in.(${list}),subcategory_id.in.(${list})`
            );
        }
        if (restriction.ids) query = query.in("id", restriction.ids);
        if (params.minPrice !== undefined)
            query = query.gte("effective_price", params.minPrice);
        if (params.maxPrice !== undefined)
            query = query.lte("effective_price", params.maxPrice);
        if (params.onSale) query = query.not("discount_price", "is", null);
        if (params.newOnly) query = query.eq("is_new_arrival", true);

        switch (params.sort) {
            case "price_asc":
                query = query.order("effective_price", { ascending: true });
                break;
            case "price_desc":
                query = query.order("effective_price", { ascending: false });
                break;
            case "popular":
                query = query
                    .order("view_count", { ascending: false })
                    .order("sold_count", { ascending: false });
                break;
            case "best_selling":
                query = query.order("sold_count", { ascending: false });
                break;
            case "rating":
                query = query
                    .order("rating_avg", { ascending: false })
                    .order("review_count", { ascending: false });
                break;
            default:
                query = query.order("created_at", { ascending: false });
        }
        query = query.order("id");

        const from = (page - 1) * PAGE_SIZE;
        const { data, count, error } = await query.range(
            from,
            from + PAGE_SIZE - 1
        );
        if (error) throw error;

        return {
            products: ((data ?? []) as unknown as ProductRow[]).map(mapProduct),
            total: count ?? 0,
            page,
            pageSize: PAGE_SIZE,
        };
    } catch (error) {
        reportError("listProducts", error);
        return empty;
    }
}

export async function getFilterOptions(): Promise<FilterOptions> {
    "use cache";
    cacheLife("minutes");
    cacheTag("catalog", "products");

    try {
        const supabase = createPublicClient();
        const { data, error } = await supabase
            .from("product_variants")
            .select("options")
            .eq("is_active", true)
            .limit(5000);
        if (error) throw error;

        const sizes = new Set<string>();
        const colors = new Set<string>();
        for (const row of (data ?? []) as { options: Record<string, string> | null }[]) {
            if (row.options?.size) sizes.add(row.options.size);
            if (row.options?.color) colors.add(row.options.color);
        }
        return {
            sizes: [...sizes].sort(),
            colors: [...colors].sort(),
        };
    } catch (error) {
        reportError("getFilterOptions", error);
        return { sizes: [], colors: [] };
    }
}

/* ------------------------------------------------------------------ */
/* Single product                                                      */
/* ------------------------------------------------------------------ */

export async function getProductBySlug(
    slug: string
): Promise<CatalogProduct | null> {
    "use cache";
    cacheLife("minutes");
    cacheTag("catalog", `product:${slug}`);

    if (!SLUG_PATTERN.test(slug)) return null;

    try {
        const supabase = createPublicClient();
        const { data, error } = await supabase
            .from("products")
            .select(PRODUCT_SELECT)
            .eq("slug", slug)
            .eq("status", "active")
            .maybeSingle();
        if (error) throw error;
        return data ? mapProduct(data as unknown as ProductRow) : null;
    } catch (error) {
        reportError("getProductBySlug", error);
        return null;
    }
}

export async function getRelatedProducts(
    productId: string,
    categoryId: string | null
): Promise<CatalogProduct[]> {
    "use cache";
    cacheLife("minutes");
    cacheTag("catalog", "products");

    try {
        const supabase = createPublicClient();
        let query = supabase
            .from("products")
            .select(PRODUCT_SELECT)
            .eq("status", "active")
            .neq("id", productId);
        if (categoryId) query = query.eq("category_id", categoryId);

        const { data, error } = await query
            .order("created_at", { ascending: false })
            .limit(4);
        if (error) throw error;
        return ((data ?? []) as unknown as ProductRow[]).map(mapProduct);
    } catch (error) {
        reportError("getRelatedProducts", error);
        return [];
    }
}

/* ------------------------------------------------------------------ */
/* Homepage (sections are controlled from the database / admin)        */
/* ------------------------------------------------------------------ */

type SectionRow = {
    id: string;
    section_key: string;
    section_type: string;
    category_id: string | null;
    max_items: number;
    homepage_section_translations: {
        locale: string;
        title: string;
        subtitle: string | null;
    }[];
};

async function fetchSectionProducts(
    supabase: SupabaseClient,
    section: SectionRow,
    tree: CategoryNode[]
): Promise<CatalogProduct[]> {
    let query = supabase
        .from("products")
        .select(PRODUCT_SELECT)
        .eq("status", "active");

    switch (section.section_type) {
        case "new_arrivals":
            query = query
                .eq("is_new_arrival", true)
                .order("created_at", { ascending: false });
            break;
        case "featured":
            query = query
                .eq("is_featured", true)
                .order("created_at", { ascending: false });
            break;
        case "best_sellers":
            query = query
                .gt("sold_count", 0)
                .order("sold_count", { ascending: false });
            break;
        case "special_offers":
        case "discounted":
            query = query
                .not("discount_price", "is", null)
                .order("created_at", { ascending: false });
            break;
        case "category": {
            const category = tree.find((c) => c.id === section.category_id);
            if (!category) return [];
            const list = [
                category.id,
                ...tree.filter((c) => c.parentId === category.id).map((c) => c.id),
            ].join(",");
            query = query
                .or(`category_id.in.(${list}),subcategory_id.in.(${list})`)
                .order("created_at", { ascending: false });
            break;
        }
        case "custom_products": {
            const { data: links, error: linkError } = await supabase
                .from("homepage_section_products")
                .select("product_id, sort_order")
                .eq("section_id", section.id)
                .order("sort_order");
            if (linkError) throw linkError;
            const ids = (links ?? []).map(
                (l: { product_id: string }) => l.product_id
            );
            if (ids.length === 0) return [];
            const { data, error } = await supabase
                .from("products")
                .select(PRODUCT_SELECT)
                .eq("status", "active")
                .in("id", ids);
            if (error) throw error;
            const byId = new Map(
                ((data ?? []) as unknown as ProductRow[]).map((r) => [r.id, r])
            );
            return ids
                .map((id: string) => byId.get(id))
                .filter((r): r is ProductRow => Boolean(r))
                .slice(0, section.max_items)
                .map(mapProduct);
        }
        default:
            return [];
    }

    const { data, error } = await query.limit(section.max_items);
    if (error) throw error;
    return ((data ?? []) as unknown as ProductRow[]).map(mapProduct);
}

function sectionHref(section: SectionRow, tree: CategoryNode[]): string {
    switch (section.section_type) {
        case "new_arrivals":
            return "/new-arrivals";
        case "special_offers":
        case "discounted":
            return "/sale";
        case "best_sellers":
            return "/shop?sort=best_selling";
        case "category": {
            const category = tree.find((c) => c.id === section.category_id);
            return category ? `/shop/${category.slug}` : "/shop";
        }
        default:
            return "/shop";
    }
}

export async function getHomepageSections(): Promise<HomeSection[]> {
    "use cache";
    cacheLife("minutes");
    cacheTag("catalog", "homepage");

    try {
        const supabase = createPublicClient();
        const tree = await getCategoryTree();

        const { data, error } = await supabase
            .from("homepage_sections")
            .select(
                "id, section_key, section_type, category_id, max_items, homepage_section_translations(locale, title, subtitle)"
            )
            .eq("is_visible", true)
            .order("sort_order");
        if (error) throw error;

        const sections = (data ?? []) as unknown as SectionRow[];
        const loaded = await Promise.all(
            sections.map(async (section) => {
                const translations = section.homepage_section_translations ?? [];
                const text = (field: "title" | "subtitle"): Localized => {
                    const bn = translations.find((t) => t.locale === "bn")?.[field] ?? "";
                    const en = translations.find((t) => t.locale === "en")?.[field] ?? "";
                    return { bn: bn || en, en: en || bn };
                };
                return {
                    key: section.section_key,
                    type: section.section_type,
                    title: text("title"),
                    subtitle: text("subtitle"),
                    href: sectionHref(section, tree),
                    products: await fetchSectionProducts(supabase, section, tree),
                } satisfies HomeSection;
            })
        );

        return loaded.filter((s) => s.products.length > 0);
    } catch (error) {
        reportError("getHomepageSections", error);
        return [];
    }
}

/* ------------------------------------------------------------------ */
/* Sitemap                                                             */
/* ------------------------------------------------------------------ */

export async function getSitemapEntries(): Promise<{
    products: { slug: string; updatedAt: string }[];
    categories: { slug: string }[];
}> {
    "use cache";
    cacheLife("hours");
    cacheTag("catalog");

    try {
        const supabase = createPublicClient();
        const [products, categories] = await Promise.all([
            supabase
                .from("products")
                .select("slug, updated_at")
                .eq("status", "active")
                .order("updated_at", { ascending: false })
                .limit(5000),
            supabase.from("categories").select("slug").eq("is_active", true),
        ]);
        if (products.error) throw products.error;
        if (categories.error) throw categories.error;

        return {
            products: ((products.data ?? []) as { slug: string; updated_at: string }[]).map((p) => ({
                slug: p.slug,
                updatedAt: p.updated_at,
            })),
            categories: (categories.data ?? []) as { slug: string }[],
        };
    } catch (error) {
        reportError("getSitemapEntries", error);
        return { products: [], categories: [] };
    }
}

/* ------------------------------------------------------------------ */
/* Reviews                                                             */
/* ------------------------------------------------------------------ */

export type CatalogReview = {
    id: string;
    reviewerName: string;
    rating: number;
    comment: string | null;
    createdAt: string;
};

/** Approved reviews of a product (the database only shows approved ones to visitors). */
export async function getProductReviews(productId: string): Promise<CatalogReview[]> {
    "use cache";
    cacheLife("minutes");
    cacheTag("catalog", "reviews");

    try {
        const supabase = createPublicClient();
        const { data, error } = await supabase
            .from("reviews")
            .select("id, reviewer_name, rating, comment, created_at")
            .eq("product_id", productId)
            .eq("status", "approved")
            .order("created_at", { ascending: false })
            .limit(50);
        if (error) throw error;
        return ((data ?? []) as { id: string; reviewer_name: string | null; rating: number; comment: string | null; created_at: string }[]).map((r) => ({
            id: r.id,
            reviewerName: r.reviewer_name || "Customer",
            rating: r.rating,
            comment: r.comment,
            createdAt: r.created_at,
        }));
    } catch (error) {
        reportError("getProductReviews", error);
        return [];
    }
}
