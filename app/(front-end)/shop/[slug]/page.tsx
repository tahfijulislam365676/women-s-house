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
    const title = `${category.name.en} | ${category.name.bn} | Women's House`;
    const description =
        category.description.bn ||
        category.description.en ||
        `Women's House (উইমেন্স হাউস) থেকে অনলাইনে ${category.name.bn} কিনুন। Shop ${category.name.en} online in Bangladesh.`;

    return {
        title,
        description,
        alternates: { canonical: `/shop/${slug}` },
        openGraph: { title, description, type: "website", url: `/shop/${slug}`, images: ["/website_logo_512.png"] },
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
