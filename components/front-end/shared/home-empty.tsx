"use client";

import { useLocale } from "@/lib/i18n/locale-provider";
import EmptyState from "./empty-state";

export default function HomeEmpty() {
    const { t } = useLocale();
    return (
        <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
            <EmptyState title={t.shop.emptyHomeTitle} text={t.shop.emptyHomeText} />
        </section>
    );
}
