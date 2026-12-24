import type {
    CatalogProduct,
    CategoryNode,
    CategoryRef,
    Localized,
} from "./types";

type TranslationRow = {
    locale: string;
    name: string;
    title?: string | null;
    description?: string | null;
};

type CategoryJoin = {
    id: string;
    slug: string;
    category_translations: { locale: string; name: string }[];
} | null;

export type ProductRow = {
    id: string;
    sku: string;
    slug: string;
    price: number;
    discount_price: number | null;
    is_new_arrival: boolean;
    is_featured: boolean;
    is_on_sale: boolean;
    rating_avg: number;
    review_count: number;
    created_at: string;
    category: CategoryJoin;
    subcategory: CategoryJoin;
    product_translations: TranslationRow[];
    product_variants: {
        id: string;
        sku: string;
        options: Record<string, string> | null;
        price: number | null;
        discount_price: number | null;
        stock_quantity: number;
        is_active: boolean;
    }[];
    product_images: {
        url: string;
        variant_id: string | null;
        sort_order: number;
        is_primary: boolean;
    }[];
};

export type CategoryRow = {
    id: string;
    parent_id: string | null;
    slug: string;
    image_url: string | null;
    category_translations: {
        locale: string;
        name: string;
        description?: string | null;
    }[];
};

export const PRODUCT_SELECT = `
    id, sku, slug, price, discount_price,
    is_new_arrival, is_featured, is_on_sale,
    rating_avg, review_count, created_at,
    category:categories!category_id(id, slug, category_translations(locale, name)),
    subcategory:categories!subcategory_id(id, slug, category_translations(locale, name)),
    product_translations(locale, name, title, description),
    product_variants(id, sku, options, price, discount_price, stock_quantity, is_active),
    product_images(url, variant_id, sort_order, is_primary)
`;

function localize<T extends { locale: string }>(
    rows: T[],
    field: keyof T
): Localized {
    const read = (locale: string): string => {
        const value = rows.find((r) => r.locale === locale)?.[field];
        return typeof value === "string" ? value : "";
    };
    const bn = read("bn");
    const en = read("en");
    return { bn: bn || en, en: en || bn };
}

function toCategoryRef(row: CategoryJoin): CategoryRef | null {
    if (!row) return null;
    return {
        id: row.id,
        slug: row.slug,
        name: localize(row.category_translations ?? [], "name"),
    };
}

export function mapProduct(row: ProductRow): CatalogProduct {
    const translations = row.product_translations ?? [];
    const activeVariants = (row.product_variants ?? []).filter(
        (v) => v.is_active
    );

    const images = [...(row.product_images ?? [])].sort(
        (a, b) =>
            Number(b.is_primary) - Number(a.is_primary) ||
            a.sort_order - b.sort_order
    );

    return {
        id: row.id,
        sku: row.sku,
        slug: row.slug,
        name: localize(translations, "name"),
        title: localize(translations, "title"),
        description: localize(translations, "description"),
        price: Number(row.price),
        discountPrice:
            row.discount_price === null ? null : Number(row.discount_price),
        images: images.filter((i) => !i.variant_id).map((i) => i.url),
        category: toCategoryRef(row.category),
        subcategory: toCategoryRef(row.subcategory),
        variants: activeVariants.map((v) => ({
            id: v.id,
            sku: v.sku,
            options: v.options ?? {},
            price: v.price === null ? null : Number(v.price),
            discountPrice:
                v.discount_price === null ? null : Number(v.discount_price),
            stock: v.stock_quantity,
            image: images.find((i) => i.variant_id === v.id)?.url ?? null,
        })),
        stock: activeVariants.reduce((sum, v) => sum + v.stock_quantity, 0),
        rating: Number(row.rating_avg),
        reviewCount: row.review_count,
        isNewArrival: row.is_new_arrival,
        isFeatured: row.is_featured,
        isOnSale: row.is_on_sale,
        createdAt: row.created_at,
    };
}

export function mapCategory(row: CategoryRow): CategoryNode {
    const translations = row.category_translations ?? [];
    return {
        id: row.id,
        parentId: row.parent_id,
        slug: row.slug,
        imageUrl: row.image_url,
        name: localize(translations, "name"),
        description: localize(translations, "description"),
    };
}
