import { Suspense } from "react";
import type { Metadata } from "next";
import CatalogPage from "@/components/front-end/shop/catalog-page";
import PageFallback from "@/components/front-end/shared/page-fallback";
import { headings } from "@/lib/catalog/headings";
import type { RawSearchParams } from "@/lib/catalog/params";

export const metadata: Metadata = {
    title: "New Arrivals | Women's House",
    alternates: { canonical: "/new-arrivals" },
};

export default function NewArrivalsPage({
    searchParams,
}: {
    searchParams: Promise<RawSearchParams>;
}) {
    return (
        <Suspense fallback={<PageFallback />}>
            <CatalogPage
                searchParams={searchParams}
                basePath="/new-arrivals"
                heading={headings.newArrivals}
                preset={{ newOnly: true }}
            />
        </Suspense>
    );
}
