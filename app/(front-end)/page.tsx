import type { Metadata } from "next";
import { getPublicSettings } from "@/lib/settings/queries";
import HeroSection from "@/components/layout/front-end/hero-section";
import HeroBanners from "@/components/front-end/home/hero-banners";
import PromoBanners from "@/components/front-end/home/promo-banners";
import NewsletterSection from "@/components/front-end/home/newsletter-section";
import ProductSection from "@/components/front-end/shared/product-section";
import HomeEmpty from "@/components/front-end/shared/home-empty";
import { getHomepageSections } from "@/lib/catalog/queries";
import { getBanners } from "@/lib/home/queries";

export const metadata: Metadata = { alternates: { canonical: "/" } };

/** Tells search engines the brand name, its spellings and its official profiles. */
function brandJsonLd(siteName: string, sameAs: string[]) {
    const url = process.env.NEXT_PUBLIC_SITE_URL || "https://womenshouse.shop";
    const alternateName = ["Womens House", "WomensHouse", "womenshouse.shop", "উইমেন্স হাউস", "উইমেন হাউস"];
    return JSON.stringify({
        "@context": "https://schema.org",
        "@graph": [
            { "@type": "OnlineStore", "@id": `${url}/#store`, name: siteName, alternateName, url, logo: `${url}/website_logo_512.png`, sameAs },
            { "@type": "WebSite", name: siteName, alternateName, url, publisher: { "@id": `${url}/#store` } },
        ],
    }).replace(/</g, "\\u003c");
}

export default async function Home() {
    const settings = await getPublicSettings();
    const [sections, banners] = await Promise.all([getHomepageSections(), getBanners()]);
    const hero = banners.filter((b) => b.placement === "hero");
    const promo = banners.filter((b) => b.placement === "promo");

    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: brandJsonLd(settings.siteName, Object.values(settings.social).filter(Boolean)) }}
            />
            {/* Banners managed in Admin -> Homepage; the original hero stays until a hero banner is added */}
            {/* The banner slider has no main heading, so give search engines and screen readers one */}
            {hero.length > 0 && <h1 className="sr-only">Women&apos;s House (উইমেন্স হাউস) - নারীদের অনলাইন ফ্যাশন শপ</h1>}
            {hero.length > 0 ? <HeroBanners banners={hero} /> : <HeroSection />}
            <PromoBanners banners={promo} />

            {sections.length === 0 ? (
                <HomeEmpty />
            ) : (
                sections.map((section) => <ProductSection key={section.key} section={section} />)
            )}

            <NewsletterSection />
        </>
    );
}
