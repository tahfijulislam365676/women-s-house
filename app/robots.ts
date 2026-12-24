import type { MetadataRoute } from "next";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://womenshouse.shop";

export default function robots(): MetadataRoute.Robots {
    return {
        rules: {
            userAgent: "*",
            allow: "/",
            disallow: [
                "/admin",
                "/account",
                "/cart",
                "/checkout",
                "/login",
                "/register",
                "/forgot-password",
                "/reset-password",
                "/track-order",
                "/order-confirmation",
                "/search",
                "/auth/",
            ],
        },
        sitemap: `${SITE_URL}/sitemap.xml`,
    };
}
