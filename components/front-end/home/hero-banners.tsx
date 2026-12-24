"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLocale } from "@/lib/i18n/locale-provider";
import { pick } from "@/lib/catalog/types";
import type { HomeBanner } from "@/lib/home/queries";

export default function HeroBanners({ banners }: { banners: HomeBanner[] }) {
    const { locale } = useLocale();
    const [index, setIndex] = useState(0);
    const [paused, setPaused] = useState(false);
    const count = banners.length;

    useEffect(() => {
        if (count < 2 || paused) return;
        const id = setInterval(() => setIndex((i) => (i + 1) % count), 6000);
        return () => clearInterval(id);
    }, [count, paused]);

    if (count === 0) return null;
    const current = Math.min(index, count - 1);

    return (
        <section
            className="relative w-full overflow-hidden bg-[#f5e9cc]"
            aria-roledescription="carousel"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
        >
            <div className="relative aspect-4/5 w-full sm:aspect-21/9">
                {banners.map((b, i) => {
                    const heading = pick(b.heading, locale);
                    const description = pick(b.description, locale);
                    const button = pick(b.buttonText, locale);
                    return (
                        <div
                            key={b.id}
                            aria-hidden={i !== current}
                            className={`absolute inset-0 transition-opacity duration-700 ${i === current ? "opacity-100" : "pointer-events-none opacity-0"}`}
                        >
                            <Image src={b.imageUrl} alt={heading} fill priority={i === 0} sizes="100vw" className="hidden object-cover sm:block" />
                            <Image src={b.mobileImageUrl ?? b.imageUrl} alt={heading} fill priority={i === 0} sizes="100vw" className="object-cover sm:hidden" />
                            <div className="absolute inset-0 bg-linear-to-r from-[#493b25]/55 via-[#493b25]/20 to-transparent" />
                            {(heading || description || button) && (
                                <div className="absolute inset-0 mx-auto flex max-w-7xl flex-col justify-center px-6 sm:px-10 lg:px-14">
                                    <div className="max-w-xl">
                                        {heading && <h2 className="text-3xl font-bold text-white drop-shadow sm:text-5xl">{heading}</h2>}
                                        {description && <p className="mt-3 text-sm text-white/90 sm:text-lg">{description}</p>}
                                        {button && b.linkUrl && (
                                            <Link
                                                href={b.linkUrl}
                                                className="mt-6 inline-block rounded-full bg-linear-to-r from-[#c2972b] to-[#e6c66f] px-7 py-3 text-sm font-semibold text-white shadow-[0_3px_12px_rgba(180,135,35,0.3)] transition-all hover:shadow-[0_0_18px_rgba(215,172,59,0.5)] active:scale-95"
                                            >
                                                {button}
                                            </Link>
                                        )}
                                    </div>
                                </div>
                            )}
                            {!button && b.linkUrl && (
                                <Link href={b.linkUrl} className="absolute inset-0" aria-label={heading || "Banner"} />
                            )}
                        </div>
                    );
                })}
            </div>

            {count > 1 && (
                <>
                    <button type="button" onClick={() => setIndex((current - 1 + count) % count)} aria-label="Previous" className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/70 p-2 text-[#493b25] backdrop-blur transition hover:bg-white active:scale-95">
                        <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button type="button" onClick={() => setIndex((current + 1) % count)} aria-label="Next" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/70 p-2 text-[#493b25] backdrop-blur transition hover:bg-white active:scale-95">
                        <ChevronRight className="h-5 w-5" />
                    </button>
                    <div className="absolute inset-x-0 bottom-3 flex justify-center gap-2">
                        {banners.map((b, i) => (
                            <button key={b.id} type="button" onClick={() => setIndex(i)} aria-label={`Slide ${i + 1}`} aria-current={i === current} className={`h-2 rounded-full transition-all ${i === current ? "w-6 bg-white" : "w-2 bg-white/60"}`} />
                        ))}
                    </div>
                </>
            )}
        </section>
    );
}
