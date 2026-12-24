import type { ListParams, SortKey } from "./types";

export type RawSearchParams = Record<string, string | string[] | undefined>;

const SORT_KEYS: SortKey[] = [
    "newest",
    "price_asc",
    "price_desc",
    "popular",
    "best_selling",
    "rating",
];

function first(value: string | string[] | undefined): string | undefined {
    return Array.isArray(value) ? value[0] : value;
}

function list(value: string | string[] | undefined): string[] {
    const items = Array.isArray(value) ? value : value ? [value] : [];
    return items
        .map((v) => v.trim().slice(0, 40))
        .filter(Boolean)
        .slice(0, 20);
}

function amount(value: string | string[] | undefined): number | undefined {
    const raw = first(value);
    if (!raw) return undefined;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 && n <= 10_000_000 ? n : undefined;
}

/** Turns the URL query string into safe, validated filter values. */
export function parseListParams(
    sp: RawSearchParams,
    preset: Partial<ListParams> = {}
): ListParams {
    const sortRaw = first(sp.sort);
    const sort = SORT_KEYS.find((k) => k === sortRaw);
    const pageRaw = Number(first(sp.page));
    const q = first(sp.q)?.trim().slice(0, 60);

    return {
        ...preset,
        q: q || preset.q,
        minPrice: amount(sp.min),
        maxPrice: amount(sp.max),
        sizes: list(sp.size),
        colors: list(sp.color),
        inStock: first(sp.stock) === "1" || preset.inStock,
        onSale: first(sp.sale) === "1" || preset.onSale,
        sort: sort ?? preset.sort ?? "newest",
        page: Number.isInteger(pageRaw) && pageRaw > 0 ? Math.min(pageRaw, 500) : 1,
    };
}
