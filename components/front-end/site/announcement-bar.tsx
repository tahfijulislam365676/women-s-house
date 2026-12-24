"use client";

import { useLocale } from "@/lib/i18n/locale-provider";
import { pick } from "@/lib/catalog/types";
import type { PublicSettings } from "@/lib/settings/queries";

export default function AnnouncementBar({ announcement }: { announcement: PublicSettings["announcement"] }) {
    const { locale } = useLocale();
    const text = pick(announcement.text, locale);
    if (!announcement.enabled || !text) return null;

    return (
        <div role="region" aria-label="Announcement" className="bg-linear-to-r from-[#c2972b] via-[#e6c66f] to-[#c2972b] px-4 py-2 text-center text-xs font-semibold text-white sm:text-sm">
            {text}
        </div>
    );
}
