"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, SlidersHorizontal } from "lucide-react";
import { useLocale } from "@/lib/i18n/locale-provider";
import {
    pick,
    type CategoryNode,
    type FilterOptions,
    type ListParams,
    type ListResult,
    type Localized,
} from "@/lib/catalog/types";
import ProductCard from "@/components/front-end/shared/product-card";
import EmptyState from "@/components/front-end/shared/empty-state";

type Props = {
    heading: Localized;
    searchMode?: boolean;
    basePath: string;
    result: ListResult;
    params: ListParams;
    categories: CategoryNode[];
    options: FilterOptions;
    activeCategory?: string;
};

const SORT_KEYS = [
    "newest",
    "price_asc",
    "price_desc",
    "popular",
    "best_selling",
    "rating",
] as const;

function buildHref(basePath: string, params: ListParams, page: number): string {
    const sp = new URLSearchParams();
    if (params.q) sp.set("q", params.q);
    if (params.sort && params.sort !== "newest") sp.set("sort", params.sort);
    if (params.minPrice !== undefined) sp.set("min", String(params.minPrice));
    if (params.maxPrice !== undefined) sp.set("max", String(params.maxPrice));
    params.sizes?.forEach((s) => sp.append("size", s));
    params.colors?.forEach((c) => sp.append("color", c));
    if (params.inStock) sp.set("stock", "1");
    if (params.onSale) sp.set("sale", "1");
    if (page > 1) sp.set("page", String(page));
    const qs = sp.toString();
    return qs ? `${basePath}?${qs}` : basePath;
}

const field =
    "w-full rounded-lg border border-[#d7ac3b]/30 bg-white/70 px-3 py-2 text-sm text-[#493b25] outline-none transition focus:border-[#d7ac3b] focus:ring-2 focus:ring-[#d7ac3b]/20";

export default function CatalogView({
    heading,
    searchMode = false,
    basePath,
    result,
    params,
    options,
}: Props) {
    const { locale, t } = useLocale();
    const [filtersOpen, setFiltersOpen] = useState(false);

    const totalPages = Math.max(1, Math.ceil(result.total / result.pageSize));
    const title =
        searchMode && params.q ? t.shop.searchTitle(params.q) : pick(heading, locale);
    const formKey = buildHref(basePath, params, 1);

    if (searchMode && !params.q) {
        return (
            <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
                <EmptyState title={pick(heading, locale)} text={t.shop.searchPrompt} />
            </section>
        );
    }

    return (
        <section className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
            <div className="mb-8">
                <nav className="mb-3 text-xs text-[#766039]">
                    <Link href="/" className="hover:text-[#c2972b]">
                        {t.shop.home}
                    </Link>
                    <span className="mx-2">/</span>
                    <span>{title}</span>
                </nav>
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <h1 className="text-3xl font-bold text-[#493b25] sm:text-4xl">{title}</h1>
                        <p className="mt-2 text-sm text-[#766039]">
                            {t.shop.resultsCount(result.total)}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => setFiltersOpen((v) => !v)}
                        aria-expanded={filtersOpen}
                        className="flex items-center gap-2 rounded-full border border-[#d7ac3b]/40 bg-white/60 px-4 py-2 text-sm font-semibold text-[#766039] backdrop-blur-xl transition hover:border-[#d7ac3b]/70 hover:text-[#c2972b]"
                    >
                        <SlidersHorizontal className="h-4 w-4" />
                        {t.shop.filters}
                    </button>
                </div>
            </div>

            <div className="space-y-6">
                {/* Filters */}
                <aside className={filtersOpen ? "block" : "hidden"}>
                    <div className="space-y-6 rounded-2xl border border-[#d7ac3b]/25 bg-linear-to-br from-[#fffdf7] via-[#fffaf0] to-[#f8efd9] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_5px_25px_rgba(180,135,35,0.08)] backdrop-blur-xl">
                        <form key={formKey} method="GET" action={basePath} className="grid items-start gap-5 sm:grid-cols-2 lg:grid-cols-4">
                            {params.q && <input type="hidden" name="q" value={params.q} />}

                            <label className="block">
                                <span className="mb-2 block text-sm font-bold text-[#493b25]">{t.shop.sortBy}</span>
                                <select
                                    name="sort"
                                    defaultValue={params.sort ?? "newest"}
                                    onChange={(e) => e.currentTarget.form?.requestSubmit()}
                                    className={field}
                                >
                                    {SORT_KEYS.map((key) => (
                                        <option key={key} value={key}>
                                            {t.shop.sort[key]}
                                        </option>
                                    ))}
                                </select>
                            </label>

                            <fieldset>
                                <legend className="mb-2 text-sm font-bold text-[#493b25]">{t.shop.price}</legend>
                                <div className="flex gap-2">
                                    <input
                                        type="number"
                                        name="min"
                                        min={0}
                                        inputMode="numeric"
                                        placeholder={t.shop.min}
                                        defaultValue={params.minPrice ?? ""}
                                        aria-label={t.shop.min}
                                        className={field}
                                    />
                                    <input
                                        type="number"
                                        name="max"
                                        min={0}
                                        inputMode="numeric"
                                        placeholder={t.shop.max}
                                        defaultValue={params.maxPrice ?? ""}
                                        aria-label={t.shop.max}
                                        className={field}
                                    />
                                </div>
                            </fieldset>

                            {options.sizes.length > 0 && (
                                <fieldset>
                                    <legend className="mb-2 text-sm font-bold text-[#493b25]">{t.shop.size}</legend>
                                    <div className="flex flex-wrap gap-2">
                                        {options.sizes.map((size) => (
                                            <label key={size} className="cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    name="size"
                                                    value={size}
                                                    defaultChecked={params.sizes?.includes(size)}
                                                    className="peer sr-only"
                                                />
                                                <span className="block rounded-lg border border-[#d7ac3b]/30 bg-white/70 px-3 py-1.5 text-xs text-[#766039] transition hover:border-[#d7ac3b] peer-checked:border-[#c2972b] peer-checked:bg-[#c2972b] peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-[#d7ac3b]/40">
                                                    {size}
                                                </span>
                                            </label>
                                        ))}
                                    </div>
                                </fieldset>
                            )}

                            {options.colors.length > 0 && (
                                <fieldset>
                                    <legend className="mb-2 text-sm font-bold text-[#493b25]">{t.shop.color}</legend>
                                    <div className="flex flex-wrap gap-2">
                                        {options.colors.map((color) => (
                                            <label key={color} className="cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    name="color"
                                                    value={color}
                                                    defaultChecked={params.colors?.includes(color)}
                                                    className="peer sr-only"
                                                />
                                                <span className="block rounded-lg border border-[#d7ac3b]/30 bg-white/70 px-3 py-1.5 text-xs text-[#766039] transition hover:border-[#d7ac3b] peer-checked:border-[#c2972b] peer-checked:bg-[#c2972b] peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-[#d7ac3b]/40">
                                                    {color}
                                                </span>
                                            </label>
                                        ))}
                                    </div>
                                </fieldset>
                            )}

                            <fieldset className="space-y-2">
                                <legend className="mb-2 text-sm font-bold text-[#493b25]">{t.shop.availability}</legend>
                                <label className="flex cursor-pointer items-center gap-2 text-sm text-[#766039]">
                                    <input type="checkbox" name="stock" value="1" defaultChecked={params.inStock} className="h-4 w-4 accent-[#c2972b]" />
                                    {t.shop.inStockOnly}
                                </label>
                                <label className="flex cursor-pointer items-center gap-2 text-sm text-[#766039]">
                                    <input type="checkbox" name="sale" value="1" defaultChecked={params.onSale} className="h-4 w-4 accent-[#c2972b]" />
                                    {t.shop.onSaleOnly}
                                </label>
                            </fieldset>

                            <div className="flex gap-2">
                                <button
                                    type="submit"
                                    className="flex-1 rounded-xl bg-linear-to-r from-[#c2972b] to-[#e6c66f] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_3px_12px_rgba(180,135,35,0.18)] transition-all hover:shadow-[0_0_18px_rgba(215,172,59,0.35)] active:scale-95"
                                >
                                    {t.shop.apply}
                                </button>
                                <Link
                                    href={params.q ? `${basePath}?q=${encodeURIComponent(params.q)}` : basePath}
                                    className="rounded-xl border border-[#d7ac3b]/40 bg-white/60 px-4 py-2.5 text-sm font-semibold text-[#766039] transition hover:border-[#d7ac3b]/70 hover:text-[#c2972b]"
                                >
                                    {t.shop.reset}
                                </Link>
                            </div>
                        </form>
                    </div>
                </aside>

                {/* Products */}
                <div>
                    {result.products.length === 0 ? (
                        <EmptyState title={t.shop.noResults} actionHref="/shop" actionLabel={t.shop.allProducts} />
                    ) : (
                        <>
                            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4">
                                {result.products.map((product) => (
                                    <ProductCard key={product.id} product={product} />
                                ))}
                            </div>

                            {totalPages > 1 && (
                                <nav className="mt-10 flex items-center justify-center gap-3" aria-label="Pagination">
                                    {result.page > 1 ? (
                                        <Link
                                            href={buildHref(basePath, params, result.page - 1)}
                                            className="flex items-center gap-1 rounded-full border border-[#d7ac3b]/40 bg-white/60 px-4 py-2 text-sm font-semibold text-[#766039] transition hover:border-[#d7ac3b]/70 hover:text-[#c2972b]"
                                        >
                                            <ChevronLeft className="h-4 w-4" />
                                            {t.shop.previous}
                                        </Link>
                                    ) : null}
                                    <span className="text-sm text-[#766039]">
                                        {t.shop.pageOf(result.page, totalPages)}
                                    </span>
                                    {result.page < totalPages ? (
                                        <Link
                                            href={buildHref(basePath, params, result.page + 1)}
                                            className="flex items-center gap-1 rounded-full border border-[#d7ac3b]/40 bg-white/60 px-4 py-2 text-sm font-semibold text-[#766039] transition hover:border-[#d7ac3b]/70 hover:text-[#c2972b]"
                                        >
                                            {t.shop.next}
                                            <ChevronRight className="h-4 w-4" />
                                        </Link>
                                    ) : null}
                                </nav>
                            )}
                        </>
                    )}
                </div>
            </div>
        </section>
    );
}
