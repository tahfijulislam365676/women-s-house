"use client";

import { Product } from "@/types/product";
import Image from "next/image";
import Link from "next/link";
import React from "react";
import { ShoppingBag, ShoppingCart, ArrowRight } from "lucide-react";
import { useLocale } from "@/lib/i18n/locale-provider";

export default function NewArrivals({
    products,
}: {
    products: Product[];
}) {
    const { t } = useLocale();

    const newProducts = products.filter(
        (product) => product.isNewArrival && product.status === "active"
    );

    return (
        <section className="mx-auto container w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">

            {/* Section Heading */}
            <div className="mb-10 flex items-end justify-between">
                <div>
                    <span className="text-xs font-semibold uppercase tracking-[0.3em] text-[#b58b2b]">
                        {t.newArrivals.eyebrow}
                    </span>

                    <h2 className="mt-2 text-3xl font-bold text-[#493b25] sm:text-4xl">
                        {t.newArrivals.title}
                    </h2>

                    <p className="mt-3 text-sm text-[#493b25]/65">
                        {t.newArrivals.subtitle}
                    </p>
                </div>

                <Link
                    href="/new-arrivals"
                    className="hidden items-center gap-2 text-sm font-semibold text-[#b58b2b] transition hover:gap-3 sm:flex"
                >
                    {t.newArrivals.viewAll} <ArrowRight size={17} />
                </Link>
            </div>

            {/* Product Grid */}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4">

                {newProducts.map((product) => {
                    const finalPrice =
                        product.discountPrice ?? product.price;

                    const discountPercentage = product.discountPrice
                        ? Math.round(
                            ((product.price - product.discountPrice) /
                                product.price) *
                            100
                        )
                        : 0;

                    return (
                        <div
                            key={product.id}
                            className="group relative overflow-hidden rounded-2xl border border-[#d7ac3b]/25 bg-linear-to-br from-[#fffdf7] via-[#fffaf0] to-[#f8efd9] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_5px_25px_rgba(180,135,35,0.08)] backdrop-blur-xl transition-all duration-500 hover:-translate-y-1 hover:border-[#d7ac3b]/50 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_12px_35px_rgba(180,135,35,0.18)]"
                        >
                            {/* Subtle Glass Highlight */}
                            <div className="pointer-events-none absolute inset-0 rounded-2xl bg-linear-to-br from-white/40 via-transparent to-[#d7ac3b]/5 opacity-70" />

                            {/* Product Image */}
                            <Link
                                href={`/product/${product.slug}`}
                                className="relative block aspect-4/5 overflow-hidden border-b border-[#d7ac3b]/15 bg-linear-to-br from-[#fffaf0] to-[#f5e9cc]"
                            >
                                <Image
                                    src={product.images[0]}
                                    alt={product.name}
                                    fill
                                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                                    className="object-cover w-full transition duration-700 group-hover:scale-105"
                                />

                                {/* Image Overlay */}
                                <div className="absolute inset-0 bg-linear-to-t from-[#493b25]/10 via-transparent to-white/10 opacity-60" />

                                {/* New Badge */}
                                {product.isNewArrival && (
                                    <span className="absolute left-3 top-3 rounded-full border border-white/40 bg-linear-to-r from-[#c2972b] to-[#e6c66f] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-[0_3px_12px_rgba(180,135,35,0.25)] backdrop-blur-md">
                                        {t.newArrivals.newBadge}
                                    </span>
                                )}

                                {/* Discount Badge */}
                                {discountPercentage > 0 && (
                                    <span className="absolute right-3 top-3 rounded-full border border-[#d7ac3b]/20 bg-white/80 px-3 py-1 text-[10px] font-bold text-[#8d6720] shadow-[0_3px_12px_rgba(180,135,35,0.12)] backdrop-blur-xl">
                                        -{discountPercentage}%
                                    </span>
                                )}
                            </Link>

                            {/* Product Information */}
                            <div className="relative p-3 sm:p-4">

                                {/* Category */}
                                <p className="text-[10px] font-bold uppercase tracking-wider text-[#b58b2b]">
                                    {product.subcategory}
                                </p>

                                {/* Product Name */}
                                <Link href={`/product/${product.slug}`}>
                                    <h3 className="mt-1 line-clamp-1 text-sm font-semibold text-[#493b25] transition duration-300 hover:text-[#c2972b] sm:text-base">
                                        {product.name}
                                    </h3>
                                </Link>

                                {/* Product Title */}
                                <p className="mt-1 line-clamp-1 text-xs text-[#766039]/70">
                                    {product.title}
                                </p>

                                {/* Price */}
                                <div className="mt-3 flex flex-wrap items-center gap-2">
                                    <span className="text-base font-bold text-[#a77b20]">
                                        ৳{finalPrice.toLocaleString("en-BD")}
                                    </span>

                                    {product.discountPrice && (
                                        <span className="text-xs text-[#9b8c72] line-through">
                                            ৳{product.price.toLocaleString("en-BD")}
                                        </span>
                                    )}
                                </div>

                                {/* Action Buttons */}
                                <div className="mt-4 flex items-center gap-2">

                                    {/* Add to Cart */}
                                    <button
                                        type="button"
                                        disabled={product.stock <= 0}
                                        aria-label={t.newArrivals.addToCart}
                                        className="group/button flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#d7ac3b]/30 bg-white/55 px-2 py-2.5 text-[#766039] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_4px_15px_rgba(180,135,35,0.05)] backdrop-blur-xl transition-all duration-300 hover:border-[#d7ac3b]/60 hover:bg-white/85 hover:text-[#c2972b] hover:shadow-[0_4px_15px_rgba(180,135,35,0.15)] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        <ShoppingCart className="h-4 w-4 shrink-0 transition-transform duration-300 group-hover/button:scale-110" />

                                        <span className="truncate text-[10px] font-semibold sm:text-xs">
                                            {t.newArrivals.addToCart}
                                        </span>
                                    </button>

                                    {/* Order Now */}
                                    <Link
                                        href={`/product/${product.slug}`}
                                        className="group/button flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#d7ac3b]/30 bg-linear-to-r from-[#c2972b] to-[#e6c66f] px-2 py-2.5 text-white shadow-[0_3px_12px_rgba(180,135,35,0.18)] transition-all duration-300 hover:from-[#b58b2b] hover:to-[#d7ac3b] hover:shadow-[0_0_18px_rgba(215,172,59,0.35)] active:scale-95"
                                    >
                                        <ShoppingBag className="h-4 w-4 shrink-0 transition-transform duration-300 group-hover/button:scale-110" />

                                        <span className="truncate text-[10px] font-semibold sm:text-xs">
                                            {t.newArrivals.orderNow}
                                        </span>
                                    </Link>

                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Mobile View All */}
            <div className="mt-8 text-center sm:hidden">
                <Link
                    href="/new-arrivals"
                    className="inline-flex items-center gap-2 rounded-full border border-[#d7ac3b]/40 bg-white/60 px-6 py-3 text-sm font-semibold text-[#766039] shadow-[0_4px_15px_rgba(180,135,35,0.08)] backdrop-blur-xl transition hover:border-[#d7ac3b]/70 hover:bg-white/90 hover:text-[#c2972b]"
                >
                    {t.newArrivals.viewAll} <ArrowRight size={16} />
                </Link>
            </div>
        </section>
    );
}