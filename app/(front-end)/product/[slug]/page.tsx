import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProductDetails from "@/components/front-end/product/product-details";
import PageFallback from "@/components/front-end/shared/page-fallback";
import { getProductBySlug, getProductReviews, getRelatedProducts } from "@/lib/catalog/queries";
import { variantPrices } from "@/lib/catalog/pricing";

export async function generateMetadata({
    params,
}: {
    params: Promise<{ slug: string }>;
}): Promise<Metadata> {
    const { slug } = await params;
    const product = await getProductBySlug(slug);
    if (!product) return {};

    const title = product.name.en || product.name.bn;
    const description = (product.description.en || product.description.bn).slice(0, 160);

    return {
        title: `${title} | Women's House`,
        description: description || undefined,
        alternates: { canonical: `/product/${slug}` },
        openGraph: {
            title,
            description: description || undefined,
            type: "website",
            images: product.images[0] ? [product.images[0]] : undefined,
        },
    };
}

async function ProductContent({
    params,
}: {
    params: Promise<{ slug: string }>;
}) {
    const { slug } = await params;
    const product = await getProductBySlug(slug);
    if (!product) notFound();

    const [related, reviews] = await Promise.all([
        getRelatedProducts(product.id, product.category?.id ?? null),
        getProductReviews(product.id),
    ]);
    const { final } = variantPrices(product, null);

    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "Product",
        name: product.name.en || product.name.bn,
        sku: product.sku,
        brand: { "@type": "Brand", name: "Women's House" },
        description: product.description.en || product.description.bn || undefined,
        image: product.images,
        offers: {
            "@type": "Offer",
            priceCurrency: "BDT",
            price: final,
            availability:
                product.stock > 0
                    ? "https://schema.org/InStock"
                    : "https://schema.org/OutOfStock",
        },
        ...(product.reviewCount > 0
            ? {
                  aggregateRating: {
                      "@type": "AggregateRating",
                      ratingValue: product.rating,
                      reviewCount: product.reviewCount,
                  },
              }
            : {}),
    };

    const site = process.env.NEXT_PUBLIC_SITE_URL || "https://womenshouse.shop";
    const crumbs = [
        { name: "Women's House", url: site },
        { name: "Shop", url: `${site}/shop` },
        { name: product.name.en || product.name.bn, url: `${site}/product/${slug}` },
    ];
    const breadcrumbLd = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: c.url })),
    };

    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd).replace(/</g, "\\u003c") }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{
                    __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
                }}
            />
            <ProductDetails product={product} related={related} reviews={reviews} />
        </>
    );
}

export default function ProductPage({
    params,
}: {
    params: Promise<{ slug: string }>;
}) {
    return (
        <Suspense fallback={<PageFallback />}>
            <ProductContent params={params} />
        </Suspense>
    );
}
