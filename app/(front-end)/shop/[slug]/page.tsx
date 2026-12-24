import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CatalogPage from "@/components/front-end/shop/catalog-page";
import PageFallback from "@/components/front-end/shared/page-fallback";
import { getCategoryTree } from "@/lib/catalog/queries";
import type { RawSearchParams } from "@/lib/catalog/params";

export async function generateMetadata({
    params,
}: {
    params: Promise<{ slug: string }>;
}): Promise<Metadata> {
    const { slug } = await params;
    const category = (await getCategoryTree()).find((c) => c.slug === slug);
    if (!category) return {};
    return {
        title: `${category.name.en} | Women's House`,
        description: category.description.en || undefined,
        alternates: { canonical: `/shop/${slug}` },
    };
}

async function CategoryContent({
    params,
    searchParams,
}: {
    params: Promise<{ slug: string }>;
    searchParams: Promise<RawSearchParams>;
}) {
    const { slug } = await params;
    const category = (await getCategoryTree()).find((c) => c.slug === slug);
    if (!category) notFound();

    return (
        <CatalogPage
            searchParams={searchParams}
            basePath={`/shop/${slug}`}
            heading={category.name}
            categorySlug={slug}
        />
    );
}

export default function CategoryPage({
    params,
    searchParams,
}: {
    params: Promise<{ slug: string }>;
    searchParams: Promise<RawSearchParams>;
}) {
    return (
        <Suspense fallback={<PageFallback />}>
            <CategoryContent params={params} searchParams={searchParams} />
        </Suspense>
    );
}
