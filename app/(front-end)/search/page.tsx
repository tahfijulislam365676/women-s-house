import { Suspense } from "react";
import type { Metadata } from "next";
import CatalogPage from "@/components/front-end/shop/catalog-page";
import PageFallback from "@/components/front-end/shared/page-fallback";
import { headings } from "@/lib/catalog/headings";
import type { RawSearchParams } from "@/lib/catalog/params";

export const metadata: Metadata = {
    title: "Search | Women's House",
    robots: { index: false },
};

export default function SearchPage({
    searchParams,
}: {
    searchParams: Promise<RawSearchParams>;
}) {
    return (
        <Suspense fallback={<PageFallback />}>
            <CatalogPage
                searchParams={searchParams}
                basePath="/search"
                heading={headings.search}
                searchMode
            />
        </Suspense>
    );
}
