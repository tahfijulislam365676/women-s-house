import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { reportError } from "@/lib/supabase/report";
import type { Localized } from "@/lib/catalog/types";

export type PublicSettings = {
    siteName: string;
    contactEmail: string;
    contactPhone: string;
    address: Localized;
    social: { facebook: string; instagram: string; youtube: string; tiktok: string };
    announcement: { enabled: boolean; text: Localized };
    maintenance: boolean;
    footerAbout: Localized;
    logoUrl: string;
    faviconUrl: string;
    pages: Record<"about" | "contact" | "faq" | "privacy" | "terms" | "returns" | "shipping", Localized>;
};

import { DEFAULT_PAGES } from "./default-pages";

const empty: Localized = { bn: "", en: "" };

export const OFFICIAL_SOCIAL = {
    facebook: "https://www.facebook.com/womenshouse2003/",
    instagram: "https://www.instagram.com/officialwomenshouse/",
    youtube: "https://www.youtube.com/@womenshousebd",
    tiktok: "https://www.tiktok.com/@womenshouse2003",
};
// The old value inserted by 004_starter_data.sql; treated as "not set".
const OLD_FACEBOOK = "https://www.facebook.com/womenshouse365676/";

export const DEFAULT_SETTINGS: PublicSettings = {
    siteName: "Women's House",
    contactEmail: "officialwomenshouse@gmail.com",
    contactPhone: "",
    address: empty,
    social: OFFICIAL_SOCIAL,
    announcement: { enabled: false, text: empty },
    maintenance: false,
    footerAbout: empty,
    logoUrl: "",
    faviconUrl: "",
    pages: DEFAULT_PAGES,
};

function str(value: unknown): string {
    return typeof value === "string" ? value : "";
}
function loc(value: unknown): Localized {
    const v = (value ?? {}) as { bn?: unknown; en?: unknown };
    return { bn: str(v.bn), en: str(v.en) };
}

/** Public website settings (name, contact, social links, announcement, pages...). Cached; admin saves refresh it. */
export async function getPublicSettings(): Promise<PublicSettings> {
    "use cache";
    cacheLife("minutes");
    cacheTag("catalog", "settings");

    try {
        const supabase = createPublicClient();
        const { data, error } = await supabase.from("site_settings").select("key, value").eq("is_public", true);
        if (error) throw error;

        const map = new Map<string, unknown>(
            ((data ?? []) as { key: string; value: unknown }[]).map((r) => [r.key, r.value])
        );
        const social = (map.get("social_links") ?? {}) as Record<string, unknown>;
        const announcement = (map.get("announcement_bar") ?? {}) as { enabled?: unknown; bn?: unknown; en?: unknown };

        return {
            siteName: str(map.get("site_name")) || DEFAULT_SETTINGS.siteName,
            contactEmail: str(map.get("contact_email")) || "officialwomenshouse@gmail.com",
            contactPhone: str(map.get("contact_phone")),
            address: loc(map.get("business_address")),
            social: {
                facebook: (str(social.facebook) !== OLD_FACEBOOK && str(social.facebook)) || OFFICIAL_SOCIAL.facebook,
                instagram: str(social.instagram) || OFFICIAL_SOCIAL.instagram,
                youtube: str(social.youtube) || OFFICIAL_SOCIAL.youtube,
                tiktok: str(social.tiktok) || OFFICIAL_SOCIAL.tiktok,
            },
            announcement: {
                enabled: announcement.enabled === true,
                text: { bn: str(announcement.bn), en: str(announcement.en) },
            },
            maintenance: map.get("maintenance_mode") === true,
            footerAbout: loc(map.get("footer_about")),
            logoUrl: str(map.get("logo_url")),
            faviconUrl: str(map.get("favicon_url")),
            pages: {
                about: loc(map.get("page_about")).bn || loc(map.get("page_about")).en ? loc(map.get("page_about")) : DEFAULT_PAGES.about,
                contact: loc(map.get("page_contact")).bn || loc(map.get("page_contact")).en ? loc(map.get("page_contact")) : DEFAULT_PAGES.contact,
                faq: loc(map.get("page_faq")).bn || loc(map.get("page_faq")).en ? loc(map.get("page_faq")) : DEFAULT_PAGES.faq,
                privacy: loc(map.get("page_privacy")).bn || loc(map.get("page_privacy")).en ? loc(map.get("page_privacy")) : DEFAULT_PAGES.privacy,
                terms: loc(map.get("page_terms")).bn || loc(map.get("page_terms")).en ? loc(map.get("page_terms")) : DEFAULT_PAGES.terms,
                returns: loc(map.get("page_returns")).bn || loc(map.get("page_returns")).en ? loc(map.get("page_returns")) : DEFAULT_PAGES.returns,
                shipping: loc(map.get("page_shipping")).bn || loc(map.get("page_shipping")).en ? loc(map.get("page_shipping")) : DEFAULT_PAGES.shipping,
            },
        };
    } catch (error) {
        reportError("getPublicSettings", error);
        return DEFAULT_SETTINGS;
    }
}
