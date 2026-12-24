export type Locale = "bn" | "en";

/** One piece of text in both languages. */
export type Localized = { bn: string; en: string };

export function pick(text: Localized, locale: Locale): string {
    return text[locale] || text[locale === "bn" ? "en" : "bn"] || "";
}

export type CatalogVariant = {
    id: string;
    sku: string;
    options: Record<string, string>;
    price: number | null;
    discountPrice: number | null;
    stock: number;
    image: string | null;
};

export type CategoryRef = { id: string; slug: string; name: Localized };

export type CatalogProduct = {
    id: string;
    sku: string;
    slug: string;
    name: Localized;
    title: Localized;
    description: Localized;
    price: number;
    discountPrice: number | null;
    images: string[];
    category: CategoryRef | null;
    subcategory: CategoryRef | null;
    variants: CatalogVariant[];
    stock: number;
    rating: number;
    reviewCount: number;
    isNewArrival: boolean;
    isFeatured: boolean;
    isOnSale: boolean;
    createdAt: string;
};

export type CategoryNode = {
    id: string;
    parentId: string | null;
    slug: string;
    imageUrl: string | null;
    name: Localized;
    description: Localized;
};

export type SortKey =
    | "newest"
    | "price_asc"
    | "price_desc"
    | "popular"
    | "best_selling"
    | "rating";

export type ListParams = {
    category?: string;
    q?: string;
    minPrice?: number;
    maxPrice?: number;
    sizes?: string[];
    colors?: string[];
    inStock?: boolean;
    onSale?: boolean;
    newOnly?: boolean;
    sort?: SortKey;
    page?: number;
};

export type ListResult = {
    products: CatalogProduct[];
    total: number;
    page: number;
    pageSize: number;
};

export type FilterOptions = { sizes: string[]; colors: string[] };

export type HomeSection = {
    key: string;
    type: string;
    title: Localized;
    subtitle: Localized;
    href: string;
    products: CatalogProduct[];
};
