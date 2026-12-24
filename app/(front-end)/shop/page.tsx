import { Suspense } from "react";
import type { Metadata } from "next";
import CatalogPage from "@/components/front-end/shop/catalog-page";
import PageFallback from "@/components/front-end/shared/page-fallback";
import { headings } from "@/lib/catalog/headings";
import type { RawSearchParams } from "@/lib/catalog/params";

export const metadata: Metadata = {
    title: "Shop | Women's House",
    alternates: { canonical: "/shop" },
};

export default function ShopPage({
    searchParams,
}: {
    searchParams: Promise<RawSearchParams>;
}) {
    return (
        <Suspense fallback={<PageFallback />}>
            <CatalogPage
                searchParams={searchParams}
                basePath="/shop"
                heading={headings.all}
                
            />
        </Suspense>
    );
}
