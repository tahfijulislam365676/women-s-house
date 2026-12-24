import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
    return {
        name: "Women's House | উইমেন্স হাউস",
        short_name: "Women's House",
        description: "বাংলাদেশে নারীদের অনলাইন ফ্যাশন শপ",
        start_url: "/",
        display: "standalone",
        background_color: "#fffaf0",
        theme_color: "#d7ac3b",
        icons: [{ src: "/website_logo_512.png", sizes: "512x512", type: "image/png" }],
    };
}
