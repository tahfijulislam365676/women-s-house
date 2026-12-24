import type { MetadataRoute } from "next";
import { getSitemapEntries } from "@/lib/catalog/queries";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://womenshouse.shop";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const { products, categories } = await getSitemapEntries();

    return [
        { url: SITE_URL, changeFrequency: "daily", priority: 1 },
        { url: `${SITE_URL}/shop`, changeFrequency: "daily", priority: 0.9 },
        { url: `${SITE_URL}/new-arrivals`, changeFrequency: "daily", priority: 0.8 },
        { url: `${SITE_URL}/sale`, changeFrequency: "daily", priority: 0.7 },
        ...["about", "contact", "faq", "shipping-policy", "return-policy", "privacy-policy", "terms"].map((page) => ({
            url: `${SITE_URL}/${page}`,
            changeFrequency: "monthly" as const,
            priority: 0.4,
        })),
        ...categories.map((c) => ({
            url: `${SITE_URL}/shop/${c.slug}`,
            changeFrequency: "daily" as const,
            priority: 0.8,
        })),
        ...products.map((p) => ({
            url: `${SITE_URL}/product/${p.slug}`,
            lastModified: p.updatedAt,
            changeFrequency: "weekly" as const,
            priority: 0.7,
        })),
    ];
}
