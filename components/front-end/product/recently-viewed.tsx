"use client";

import { useEffect, useState } from "react";
import { useLocale } from "@/lib/i18n/locale-provider";
import { getProductsBySlugs } from "@/lib/catalog/actions";
import type { CatalogProduct } from "@/lib/catalog/types";
import ProductCard from "@/components/front-end/shared/product-card";

const KEY = "wh-recent";
const MAX = 9;

/** Remembers the products this visitor looked at (in this browser only) and shows the others. */
export default function RecentlyViewed({ currentSlug }: { currentSlug: string }) {
    const { t } = useLocale();
    const [products, setProducts] = useState<CatalogProduct[]>([]);

    useEffect(() => {
        let list: string[] = [];
        try {
            const parsed: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? "[]");
            if (Array.isArray(parsed)) list = parsed.filter((s): s is string => typeof s === "string");
        } catch {
            list = [];
        }
        const others = list.filter((s) => s !== currentSlug).slice(0, 4);
        try {
            window.localStorage.setItem(KEY, JSON.stringify([currentSlug, ...list.filter((s) => s !== currentSlug)].slice(0, MAX)));
        } catch {
            /* storage blocked: the list just will not be remembered */
        }

        let cancelled = false;
        if (others.length) {
            getProductsBySlugs(others)
                .then((items) => !cancelled && setProducts(items))
                .catch(() => undefined);
        }
        return () => {
            cancelled = true;
        };
    }, [currentSlug]);

    if (products.length === 0) return null;

    return (
        <section className="mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
            <h2 className="mb-6 text-2xl font-bold text-[#493b25]">{t.recent.title}</h2>
            <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
                {products.map((p) => (
                    <ProductCard key={p.id} product={p} />
                ))}
            </div>
        </section>
    );
}
