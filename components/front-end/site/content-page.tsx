"use client";

import { useLocale } from "@/lib/i18n/locale-provider";
import { pick, type Localized } from "@/lib/catalog/types";
import type { PublicSettings } from "@/lib/settings/queries";

type PageKey = keyof PublicSettings["pages"];

export default function ContentPage({
    pageKey,
    content,
    contact,
}: {
    pageKey: PageKey;
    content: Localized;
    contact?: { email: string; phone: string; address: Localized };
}) {
    const { locale, t } = useLocale();
    const text = pick(content, locale);

    return (
        <section className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
            <h1 className="text-3xl font-bold text-[#493b25] sm:text-4xl">{t.pages[pageKey]}</h1>

            {contact && (contact.email || contact.phone || pick(contact.address, locale)) && (
                <dl className="mt-6 grid gap-4 rounded-2xl border border-[#d7ac3b]/25 bg-white/60 p-5 text-sm sm:grid-cols-3">
                    {contact.email && (
                        <div><dt className="text-xs text-[#766039]">{t.pages.email}</dt><dd className="font-semibold text-[#493b25]"><a href={`mailto:${contact.email}`} className="break-all hover:text-[#c2972b]">{contact.email}</a></dd></div>
                    )}
                    {contact.phone && (
                        <div><dt className="text-xs text-[#766039]">{t.pages.phone}</dt><dd className="font-semibold text-[#493b25]"><a href={`tel:${contact.phone}`} className="hover:text-[#c2972b]">{contact.phone}</a></dd></div>
                    )}
                    {pick(contact.address, locale) && (
                        <div><dt className="text-xs text-[#766039]">{t.pages.address}</dt><dd className="font-semibold text-[#493b25]">{pick(contact.address, locale)}</dd></div>
                    )}
                </dl>
            )}

            {text ? (
                <div className="mt-6 whitespace-pre-line text-[15px] leading-8 text-[#766039]">{text}</div>
            ) : !contact ? (
                <p className="mt-6 text-[#766039]">{t.pages.comingSoon}</p>
            ) : null}
        </section>
    );
}
