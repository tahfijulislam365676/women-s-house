"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ImageOff, Minus, Plus, ShoppingBag, ShoppingCart, Star } from "lucide-react";
import { useLocale } from "@/lib/i18n/locale-provider";
import { useCart } from "@/lib/cart/cart-store";
import { pick, type CatalogProduct, type CatalogVariant } from "@/lib/catalog/types";
import { discountPercent, variantPrices } from "@/lib/catalog/pricing";
import { formatPrice } from "@/lib/format";
import ProductCard from "@/components/front-end/shared/product-card";
import WishlistButton from "@/components/front-end/product/wishlist-button";
import ReviewsSection from "@/components/front-end/product/reviews-section";
import RecentlyViewed from "@/components/front-end/product/recently-viewed";
import type { CatalogReview } from "@/lib/catalog/queries";

function optionKeys(variants: CatalogVariant[]): string[] {
    const keys: string[] = [];
    for (const v of variants) {
        for (const key of Object.keys(v.options)) {
            if (!keys.includes(key)) keys.push(key);
        }
    }
    // size and color first
    return keys.sort((a, b) => {
        const order = ["size", "color"];
        const ai = order.indexOf(a);
        const bi = order.indexOf(b);
        return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
    });
}

export default function ProductDetails({
    product,
    related,
    reviews,
}: {
    product: CatalogProduct;
    related: CatalogProduct[];
    reviews: CatalogReview[];
}) {
    const { locale, t } = useLocale();
    const router = useRouter();
    const { add } = useCart();

    const keys = useMemo(() => optionKeys(product.variants), [product.variants]);

    // Start on the first variant that is in stock (or the first one).
    const initial = product.variants.find((v) => v.stock > 0) ?? product.variants[0];
    const [selected, setSelected] = useState<Record<string, string>>(initial?.options ?? {});
    const [quantity, setQuantity] = useState(1);
    const [activeImage, setActiveImage] = useState(0);
    const [added, setAdded] = useState(false);

    const variant = useMemo(
        () =>
            product.variants.find((v) =>
                keys.every((k) => (v.options[k] ?? "") === (selected[k] ?? ""))
            ) ?? null,
        [product.variants, keys, selected]
    );

    const gallery = useMemo(() => {
        const list = [...product.images];
        if (variant?.image && !list.includes(variant.image)) list.unshift(variant.image);
        return list;
    }, [product.images, variant]);

    const prices = variantPrices(product, variant);
    const percent = discountPercent(prices.base, prices.final);
    const stock = variant?.stock ?? 0;
    const canBuy = Boolean(variant) && stock > 0;
    const safeQuantity = Math.min(quantity, Math.max(stock, 1));
    const image = gallery[Math.min(activeImage, Math.max(gallery.length - 1, 0))];

    function isValueAvailable(key: string, value: string): boolean {
        return product.variants.some(
            (v) =>
                v.stock > 0 &&
                v.options[key] === value &&
                keys.every((k) => k === key || !selected[k] || v.options[k] === selected[k])
        );
    }

    function chooseOption(key: string, value: string) {
        const next = { ...selected, [key]: value };
        // If the new combination does not exist, fall back to a variant that has this value.
        const exists = product.variants.some((v) => keys.every((k) => v.options[k] === next[k]));
        if (exists) {
            setSelected(next);
        } else {
            const fallback =
                product.variants.find((v) => v.options[key] === value && v.stock > 0) ??
                product.variants.find((v) => v.options[key] === value);
            if (fallback) setSelected(fallback.options);
        }
        setActiveImage(0);
        setQuantity(1);
    }

    function handleAdd(): boolean {
        if (!variant || !canBuy) return false;
        add(variant.id, safeQuantity);
        return true;
    }

    function addToCart() {
        if (!handleAdd()) return;
        setAdded(true);
        setTimeout(() => setAdded(false), 1800);
    }

    function buyNow() {
        if (handleAdd()) router.push("/cart");
    }

    const rating = product.rating;
    const name = pick(product.name, locale);
    const category = product.subcategory ?? product.category;

    return (
        <>
            <section className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
                <nav className="mb-6 text-xs text-[#766039]">
                    <Link href="/" className="hover:text-[#c2972b]">{t.shop.home}</Link>
                    <span className="mx-2">/</span>
                    <Link href="/shop" className="hover:text-[#c2972b]">{t.shop.allProducts}</Link>
                    {category && (
                        <>
                            <span className="mx-2">/</span>
                            <Link href={`/shop/${category.slug}`} className="hover:text-[#c2972b]">
                                {pick(category.name, locale)}
                            </Link>
                        </>
                    )}
                </nav>

                <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
                    {/* Gallery */}
                    <div>
                        <div className="relative aspect-4/5 overflow-hidden rounded-2xl border border-[#d7ac3b]/25 bg-linear-to-br from-[#fffaf0] to-[#f5e9cc] shadow-[0_5px_25px_rgba(180,135,35,0.08)]">
                            {image ? (
                                <Image
                                    src={image}
                                    alt={name}
                                    fill
                                    priority
                                    sizes="(max-width: 1024px) 100vw, 50vw"
                                    className="object-cover"
                                />
                            ) : (
                                <div className="flex h-full flex-col items-center justify-center gap-2 text-[#b58b2b]/60">
                                    <ImageOff className="h-10 w-10" />
                                    <span className="text-sm">{t.product.noImage}</span>
                                </div>
                            )}
                            {percent > 0 && (
                                <span className="absolute left-4 top-4 rounded-full bg-linear-to-r from-[#c2972b] to-[#e6c66f] px-3 py-1 text-xs font-bold text-white shadow-[0_3px_12px_rgba(180,135,35,0.25)]">
                                    {t.product.off(percent)}
                                </span>
                            )}
                        </div>

                        {gallery.length > 1 && (
                            <div className="mt-4 grid grid-cols-5 gap-3">
                                {gallery.map((src, index) => (
                                    <button
                                        key={src}
                                        type="button"
                                        onClick={() => setActiveImage(index)}
                                        aria-label={`${name} ${index + 1}`}
                                        aria-current={index === activeImage}
                                        className={`relative aspect-square overflow-hidden rounded-xl border-2 transition ${index === activeImage ? "border-[#c2972b]" : "border-[#d7ac3b]/20 hover:border-[#d7ac3b]/60"}`}
                                    >
                                        <Image src={src} alt="" fill sizes="100px" className="object-cover" />
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Info */}
                    <div>
                        {category && (
                            <p className="text-xs font-bold uppercase tracking-wider text-[#b58b2b]">
                                {pick(category.name, locale)}
                            </p>
                        )}
                        <h1 className="mt-2 text-3xl font-bold text-[#493b25] sm:text-4xl">{name}</h1>
                        {pick(product.title, locale) && (
                            <p className="mt-2 text-[#766039]">{pick(product.title, locale)}</p>
                        )}

                        <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-[#766039]">
                            <span>
                                {t.product.sku}: {variant?.sku ?? product.sku}
                            </span>
                            <span className="flex items-center gap-1">
                                <Star className="h-4 w-4 fill-[#d7ac3b] text-[#d7ac3b]" />
                                {product.reviewCount > 0
                                    ? t.product.rating(rating, product.reviewCount)
                                    : t.product.noRating}
                            </span>
                        </div>

                        <div className="mt-5 flex flex-wrap items-baseline gap-3">
                            <span className="text-3xl font-bold text-[#a77b20]">{formatPrice(prices.final)}</span>
                            {prices.final < prices.base && (
                                <span className="text-lg text-[#9b8c72] line-through">{formatPrice(prices.base)}</span>
                            )}
                        </div>

                        {/* Options */}
                        {keys.length > 0 && (
                            <div className="mt-6 space-y-5">
                                {keys.map((key) => {
                                    const values = [
                                        ...new Set(product.variants.map((v) => v.options[key]).filter(Boolean)),
                                    ];
                                    return (
                                        <fieldset key={key}>
                                            <legend className="mb-2 text-sm font-bold text-[#493b25]">
                                                {t.product.options[key] ?? key}
                                                {selected[key] && (
                                                    <span className="ml-2 font-normal text-[#766039]">{selected[key]}</span>
                                                )}
                                            </legend>
                                            <div className="flex flex-wrap gap-2">
                                                {values.map((value) => {
                                                    const active = selected[key] === value;
                                                    const available = isValueAvailable(key, value);
                                                    return (
                                                        <button
                                                            key={value}
                                                            type="button"
                                                            onClick={() => chooseOption(key, value)}
                                                            aria-pressed={active}
                                                            className={`rounded-xl border px-4 py-2 text-sm transition active:scale-95 ${
                                                                active
                                                                    ? "border-[#c2972b] bg-[#c2972b] text-white shadow-[0_3px_12px_rgba(180,135,35,0.2)]"
                                                                    : available
                                                                      ? "border-[#d7ac3b]/30 bg-white/70 text-[#766039] hover:border-[#d7ac3b]"
                                                                      : "border-dashed border-[#d7ac3b]/25 bg-white/40 text-[#9b8c72] line-through"
                                                            }`}
                                                        >
                                                            {value}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </fieldset>
                                    );
                                })}
                            </div>
                        )}

                        {/* Stock */}
                        <p className={`mt-5 text-sm font-semibold ${!variant ? "text-red-700" : stock === 0 ? "text-red-700" : "text-green-700"}`}>
                            {!variant
                                ? t.product.unavailable
                                : stock === 0
                                  ? t.product.outOfStock
                                  : stock <= 5
                                    ? t.product.onlyLeft(stock)
                                    : t.product.inStock}
                        </p>

                        {safeQuantity > 1 && (
                            <p className="mt-4 text-lg font-bold text-[#493b25]" aria-live="polite">
                                {locale === "bn" ? "মোট দাম" : "Total"} ({safeQuantity}): <span className="text-[#a77b20]">{formatPrice(prices.final * safeQuantity)}</span>
                            </p>
                        )}

                        {/* Quantity + buttons */}
                        <div className="mt-6 flex flex-wrap items-center gap-4">
                            <div className="flex items-center rounded-xl border border-[#d7ac3b]/30 bg-white/70">
                                <button
                                    type="button"
                                    onClick={() => setQuantity(Math.max(1, safeQuantity - 1))}
                                    disabled={!canBuy || safeQuantity <= 1}
                                    aria-label="-"
                                    className="px-3 py-2.5 text-[#766039] transition hover:text-[#c2972b] disabled:opacity-40"
                                >
                                    <Minus className="h-4 w-4" />
                                </button>
                                <span aria-label={t.product.quantity} className="w-10 text-center text-sm font-semibold text-[#493b25]">
                                    {safeQuantity}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setQuantity(Math.min(stock, safeQuantity + 1))}
                                    disabled={!canBuy || safeQuantity >= stock}
                                    aria-label="+"
                                    className="px-3 py-2.5 text-[#766039] transition hover:text-[#c2972b] disabled:opacity-40"
                                >
                                    <Plus className="h-4 w-4" />
                                </button>
                            </div>

                            <button
                                type="button"
                                onClick={addToCart}
                                disabled={!canBuy}
                                className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#d7ac3b]/40 bg-white/70 px-5 py-3 text-sm font-semibold text-[#766039] transition-all hover:border-[#d7ac3b]/70 hover:text-[#c2972b] hover:shadow-[0_4px_15px_rgba(180,135,35,0.15)] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {added ? <Check className="h-4 w-4" /> : <ShoppingCart className="h-4 w-4" />}
                                {added ? t.product.added : t.product.addToCart}
                            </button>

                            <button
                                type="button"
                                onClick={buyNow}
                                disabled={!canBuy}
                                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-linear-to-r from-[#c2972b] to-[#e6c66f] px-5 py-3 text-sm font-semibold text-white shadow-[0_3px_12px_rgba(180,135,35,0.18)] transition-all hover:from-[#b58b2b] hover:to-[#d7ac3b] hover:shadow-[0_0_18px_rgba(215,172,59,0.35)] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <ShoppingBag className="h-4 w-4" />
                                {t.product.buyNow}
                            </button>

                            <WishlistButton productId={product.id} slug={product.slug} />
                        </div>

                        {pick(product.description, locale) && (
                            <div className="mt-8 border-t border-[#d7ac3b]/20 pt-6">
                                <h2 className="mb-3 text-lg font-bold text-[#493b25]">{t.product.description}</h2>
                                <p className="whitespace-pre-line text-sm leading-7 text-[#766039]">
                                    {pick(product.description, locale)}
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            </section>

            <ReviewsSection productId={product.id} reviews={reviews} />
            <RecentlyViewed currentSlug={product.slug} />

            {related.length > 0 && (
                <section className="mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
                    <h2 className="mb-6 text-2xl font-bold text-[#493b25]">{t.product.related}</h2>
                    <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
                        {related.map((p) => (
                            <ProductCard key={p.id} product={p} />
                        ))}
                    </div>
                </section>
            )}
        </>
    );
}
