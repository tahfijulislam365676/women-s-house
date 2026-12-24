"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useLocale } from "@/lib/i18n/locale-provider";
import { pick, type HomeSection } from "@/lib/catalog/types";
import ProductCard from "./product-card";

export default function ProductSection({ section }: { section: HomeSection }) {
    const { locale, t } = useLocale();

    return (
        <section className="mx-auto container w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
            <div className="mb-10 flex items-end justify-between">
                <div>
                    <span className="text-xs font-semibold uppercase tracking-[0.3em] text-[#b58b2b]">
                        {t.newArrivals.eyebrow}
                    </span>
                    <h2 className="mt-2 text-3xl font-bold text-[#493b25] sm:text-4xl">
                        {pick(section.title, locale)}
                    </h2>
                    {pick(section.subtitle, locale) && (
                        <p className="mt-3 text-sm text-[#493b25]/65">
                            {pick(section.subtitle, locale)}
                        </p>
                    )}
                </div>

                <Link
                    href={section.href}
                    className="hidden items-center gap-2 text-sm font-semibold text-[#b58b2b] transition hover:gap-3 sm:flex"
                >
                    {t.newArrivals.viewAll} <ArrowRight size={17} />
                </Link>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4">
                {section.products.map((product) => (
                    <ProductCard key={product.id} product={product} />
                ))}
            </div>

            <div className="mt-8 text-center sm:hidden">
                <Link
                    href={section.href}
                    className="inline-flex items-center gap-2 rounded-full border border-[#d7ac3b]/40 bg-white/60 px-6 py-3 text-sm font-semibold text-[#766039] shadow-[0_4px_15px_rgba(180,135,35,0.08)] backdrop-blur-xl transition hover:border-[#d7ac3b]/70 hover:bg-white/90 hover:text-[#c2972b]"
                >
                    {t.newArrivals.viewAll} <ArrowRight size={16} />
                </Link>
            </div>
        </section>
    );
}
