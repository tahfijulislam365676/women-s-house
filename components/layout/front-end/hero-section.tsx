"use client";

import Link from "next/link";
import { useLocale } from "@/lib/i18n/locale-provider";

export default function HeroSection() {
    const { t } = useLocale();

    return (
        <section className="relative flex min-h-125 w-full items-center justify-center overflow-hidden sm:min-h-150">

            {/* Background Image */}
            <img
                src="/images/heroImage.webp"
                fetchPriority="high"
                alt="Women's House Fashion Collection"
                className="absolute inset-0 h-full w-full object-cover object-center"
            />

            {/* Image Overlay */}
            <div className="absolute inset-0 bg-linear-to-r from-[#170912]/70 via-[#170912]/35 to-transparent" />

            {/* Content Over Image */}
            <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
                <div className="max-w-2xl">

                    <span className="mb-5 inline-block rounded-full border border-[#e2c36e]/60 bg-white/10 px-5 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#f4d98c] backdrop-blur-sm">
                        {t.hero.badge}
                    </span>

                    <h1 className="text-4xl font-bold leading-tight text-white sm:text-5xl lg:text-7xl">
                        {t.hero.titleLine1}
                        <span className="block text-[#e2c36e]">
                            {t.hero.titleLine2}
                        </span>
                    </h1>

                    <p className="mt-6 max-w-lg text-sm leading-7 text-white/85 sm:text-base">
                        {t.hero.description}
                    </p>

                    <div className="mt-9 flex flex-wrap gap-4">
                        <Link
                            href="/shop"
                            className="rounded-full bg-[#d7ac3b] px-8 py-3.5 text-sm font-semibold text-[#170912] transition-all duration-300 hover:-translate-y-1 hover:bg-[#e8c96e] hover:shadow-lg"
                        >
                            {t.hero.shopNow}
                        </Link>

                        <Link
                            href="/new-arrivals"
                            className="rounded-full border border-white/70 bg-white/10 px-8 py-3.5 text-sm font-semibold text-white backdrop-blur-sm transition-all duration-300 hover:bg-white hover:text-[#493b25]"
                        >
                            {t.hero.explore}
                        </Link>
                    </div>

                </div>
            </div>

        </section>
    );
}
