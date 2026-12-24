import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { reportError } from "@/lib/supabase/report";
import type { Localized } from "@/lib/catalog/types";

export type HomeBanner = {
    id: string;
    placement: "hero" | "promo";
    imageUrl: string;
    mobileImageUrl: string | null;
    linkUrl: string | null;
    heading: Localized;
    description: Localized;
    buttonText: Localized;
};

type Row = {
    id: string;
    placement: "hero" | "promo";
    image_url: string;
    mobile_image_url: string | null;
    link_url: string | null;
    banner_translations: { locale: string; heading: string | null; description: string | null; button_text: string | null }[];
};

/** Active banners (RLS already hides inactive and out-of-date ones). */
export async function getBanners(): Promise<HomeBanner[]> {
    "use cache";
    cacheLife("minutes");
    cacheTag("catalog", "homepage");

    try {
        const supabase = createPublicClient();
        const { data, error } = await supabase
            .from("banners")
            .select("id, placement, image_url, mobile_image_url, link_url, banner_translations(locale, heading, description, button_text)")
            .order("sort_order");
        if (error) throw error;

        return ((data ?? []) as unknown as Row[]).map((b) => {
            const text = (field: "heading" | "description" | "button_text"): Localized => {
                const bn = b.banner_translations.find((t) => t.locale === "bn")?.[field] ?? "";
                const en = b.banner_translations.find((t) => t.locale === "en")?.[field] ?? "";
                return { bn: bn || en, en: en || bn };
            };
            return {
                id: b.id,
                placement: b.placement,
                imageUrl: b.image_url,
                mobileImageUrl: b.mobile_image_url,
                linkUrl: b.link_url,
                heading: text("heading"),
                description: text("description"),
                buttonText: text("button_text"),
            };
        });
    } catch (error) {
        reportError("getBanners", error);
        return [];
    }
}
