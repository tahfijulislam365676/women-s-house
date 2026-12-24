"use client";

import Image from "next/image";
import Link from "next/link";
import { useLocale } from "@/lib/i18n/locale-provider";
import { pick } from "@/lib/catalog/types";
import type { HomeBanner } from "@/lib/home/queries";

export default function PromoBanners({ banners }: { banners: HomeBanner[] }) {
    const { locale } = useLocale();
    if (banners.length === 0) return null;

    return (
        <section className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <div className={`grid gap-4 sm:gap-6 ${banners.length > 1 ? "sm:grid-cols-2" : ""} ${banners.length > 2 ? "lg:grid-cols-3" : ""}`}>
                {banners.map((b) => {
                    const heading = pick(b.heading, locale);
                    const description = pick(b.description, locale);
                    const card = (
                        <div className="group relative aspect-16/7 overflow-hidden rounded-2xl border border-[#d7ac3b]/25 shadow-[0_5px_25px_rgba(180,135,35,0.08)]">
                            <Image src={b.imageUrl} alt={heading} fill sizes="(max-width: 640px) 100vw, 50vw" className="object-cover transition duration-700 group-hover:scale-105" />
                            {(heading || description) && (
                                <>
                                    <div className="absolute inset-0 bg-linear-to-t from-[#493b25]/60 via-transparent to-transparent" />
                                    <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                                        {heading && <h3 className="text-lg font-bold">{heading}</h3>}
                                        {description && <p className="mt-1 text-xs text-white/90">{description}</p>}
                                    </div>
                                </>
                            )}
                        </div>
                    );
                    return b.linkUrl ? <Link key={b.id} href={b.linkUrl}>{card}</Link> : <div key={b.id}>{card}</div>;
                })}
            </div>
        </section>
    );
}
