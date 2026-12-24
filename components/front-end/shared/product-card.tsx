"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, ImageOff, ShoppingBag, ShoppingCart } from "lucide-react";
import { useLocale } from "@/lib/i18n/locale-provider";
import { useCart } from "@/lib/cart/cart-store";
import { pick, type CatalogProduct } from "@/lib/catalog/types";
import { discountPercent } from "@/lib/catalog/pricing";
import { formatPrice } from "@/lib/format";

const baseButton =
    "group/button flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl border px-2 py-2.5 transition-all duration-300 active:scale-95";

export default function ProductCard({ product }: { product: CatalogProduct }) {
    const { locale, t } = useLocale();
    const { add } = useCart();
    const [added, setAdded] = useState(false);
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

    const finalPrice = product.discountPrice ?? product.price;
    const percent = discountPercent(product.price, finalPrice);
    const outOfStock = product.stock <= 0;
    const singleVariant =
        product.variants.length === 1 ? product.variants[0] : null;
    const category = product.subcategory ?? product.category;
    const href = `/product/${product.slug}`;

    function handleAdd() {
        if (!singleVariant) return;
        add(singleVariant.id, 1);
        setAdded(true);
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => setAdded(false), 1600);
    }

    const cartLabel = added ? t.product.added : t.newArrivals.addToCart;

    return (
        <div className="group relative overflow-hidden rounded-2xl border border-[#d7ac3b]/25 bg-linear-to-br from-[#fffdf7] via-[#fffaf0] to-[#f8efd9] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_5px_25px_rgba(180,135,35,0.08)] backdrop-blur-xl transition-all duration-500 hover:-translate-y-1 hover:border-[#d7ac3b]/50 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_12px_35px_rgba(180,135,35,0.18)]">
            <div className="pointer-events-none absolute inset-0 rounded-2xl bg-linear-to-br from-white/40 via-transparent to-[#d7ac3b]/5 opacity-70" />

            <Link
                href={href}
                className="relative block aspect-4/5 overflow-hidden border-b border-[#d7ac3b]/15 bg-linear-to-br from-[#fffaf0] to-[#f5e9cc]"
            >
                {product.images[0] ? (
                    <Image
                        src={product.images[0]}
                        alt={pick(product.name, locale)}
                        fill
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                        className="w-full object-cover transition duration-700 group-hover:scale-105"
                    />
                ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-[#b58b2b]/60">
                        <ImageOff className="h-8 w-8" />
                        <span className="text-xs">{t.product.noImage}</span>
                    </div>
                )}

                <div className="absolute inset-0 bg-linear-to-t from-[#493b25]/10 via-transparent to-white/10 opacity-60" />

                {product.isNewArrival && (
                    <span className="absolute left-3 top-3 rounded-full border border-white/40 bg-linear-to-r from-[#c2972b] to-[#e6c66f] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-[0_3px_12px_rgba(180,135,35,0.25)] backdrop-blur-md">
                        {t.newArrivals.newBadge}
                    </span>
                )}

                {percent > 0 && (
                    <span className="absolute right-3 top-3 rounded-full border border-[#d7ac3b]/20 bg-white/80 px-3 py-1 text-[10px] font-bold text-[#8d6720] shadow-[0_3px_12px_rgba(180,135,35,0.12)] backdrop-blur-xl">
                        -{percent}%
                    </span>
                )}

                {outOfStock && (
                    <span className="absolute inset-x-0 bottom-0 bg-[#493b25]/75 py-1.5 text-center text-xs font-semibold text-white">
                        {t.product.outOfStock}
                    </span>
                )}
            </Link>

            <div className="relative p-3 sm:p-4">
                {category && (
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#b58b2b]">
                        {pick(category.name, locale)}
                    </p>
                )}

                <Link href={href}>
                    <h3 className="mt-1 line-clamp-1 text-sm font-semibold text-[#493b25] transition duration-300 hover:text-[#c2972b] sm:text-base">
                        {pick(product.name, locale)}
                    </h3>
                </Link>

                {pick(product.title, locale) && (
                    <p className="mt-1 line-clamp-1 text-xs text-[#766039]/70">
                        {pick(product.title, locale)}
                    </p>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="text-base font-bold text-[#a77b20]">
                        {formatPrice(finalPrice)}
                    </span>
                    {product.discountPrice !== null && (
                        <span className="text-xs text-[#9b8c72] line-through">
                            {formatPrice(product.price)}
                        </span>
                    )}
                </div>

                <div className="mt-4 flex items-center gap-2">
                    {singleVariant ? (
                        <button
                            type="button"
                            onClick={handleAdd}
                            disabled={outOfStock}
                            aria-label={cartLabel}
                            className={`${baseButton} border-[#d7ac3b]/30 bg-white/55 text-[#766039] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_4px_15px_rgba(180,135,35,0.05)] backdrop-blur-xl hover:border-[#d7ac3b]/60 hover:bg-white/85 hover:text-[#c2972b] hover:shadow-[0_4px_15px_rgba(180,135,35,0.15)] disabled:cursor-not-allowed disabled:opacity-50`}
                        >
                            {added ? (
                                <Check className="h-4 w-4 shrink-0" />
                            ) : (
                                <ShoppingCart className="h-4 w-4 shrink-0 transition-transform duration-300 group-hover/button:scale-110" />
                            )}
                            <span className="truncate text-[10px] font-semibold sm:text-xs">
                                {cartLabel}
                            </span>
                        </button>
                    ) : (
                        <Link
                            href={href}
                            className={`${baseButton} border-[#d7ac3b]/30 bg-white/55 text-[#766039] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_4px_15px_rgba(180,135,35,0.05)] backdrop-blur-xl hover:border-[#d7ac3b]/60 hover:bg-white/85 hover:text-[#c2972b] hover:shadow-[0_4px_15px_rgba(180,135,35,0.15)]`}
                        >
                            <ShoppingCart className="h-4 w-4 shrink-0 transition-transform duration-300 group-hover/button:scale-110" />
                            <span className="truncate text-[10px] font-semibold sm:text-xs">
                                {t.product.selectOptions}
                            </span>
                        </Link>
                    )}

                    <Link
                        href={href}
                        className={`${baseButton} border-[#d7ac3b]/30 bg-linear-to-r from-[#c2972b] to-[#e6c66f] text-white shadow-[0_3px_12px_rgba(180,135,35,0.18)] hover:from-[#b58b2b] hover:to-[#d7ac3b] hover:shadow-[0_0_18px_rgba(215,172,59,0.35)]`}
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
}
