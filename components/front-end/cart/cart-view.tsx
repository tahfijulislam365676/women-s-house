"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ImageOff, Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { useLocale } from "@/lib/i18n/locale-provider";
import { useCart } from "@/lib/cart/cart-store";
import { priceCart, type PricedCart } from "@/lib/cart/actions";
import { pick } from "@/lib/catalog/types";
import { formatPrice } from "@/lib/format";
import EmptyState from "@/components/front-end/shared/empty-state";

type Loaded = { key: string; cart: PricedCart | null };

export default function CartView() {
    const { locale, t } = useLocale();
    const { lines, setQuantity, remove } = useCart();
    const [loaded, setLoaded] = useState<Loaded | null>(null);

    // Reprice on the server whenever the cart changes. Only ids + quantities are sent.
    const key = lines.map((l) => `${l.variantId}:${l.quantity}`).join("|");

    useEffect(() => {
        if (!key) return;
        let cancelled = false;
        priceCart(lines)
            .then((cart) => {
                if (!cancelled) setLoaded({ key, cart });
            })
            .catch(() => {
                if (!cancelled) setLoaded({ key, cart: null });
            });
        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]);

    if (lines.length === 0) {
        return (
            <section className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
                <EmptyState
                    title={t.cart.empty}
                    text={t.cart.emptyHint}
                    actionHref="/shop"
                    actionLabel={t.cart.continueShopping}
                    icon={<ShoppingCart className="h-6 w-6" />}
                />
            </section>
        );
    }

    const loading = !loaded || loaded.key !== key;
    const cart = loading ? null : loaded.cart;

    return (
        <section className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
            <h1 className="mb-8 text-3xl font-bold text-[#493b25] sm:text-4xl">{t.cart.title}</h1>

            {loading && <p className="mb-4 text-sm text-[#766039]">{t.cart.loading}</p>}
            {!loading && !cart && (
                <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
                    {t.cart.loadFailed}
                </p>
            )}

            <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
                <ul className="space-y-4">
                    {lines.map((line) => {
                        const priced = cart?.lines.find((l) => l.variantId === line.variantId);
                        const unavailable = priced?.status === "unavailable";
                        const outOfStock = priced?.status === "out_of_stock";
                        const max = priced ? Math.max(priced.available, 1) : 100;
                        const name = priced?.name ? pick(priced.name, locale) : "…";

                        return (
                            <li
                                key={line.variantId}
                                className="flex gap-4 rounded-2xl border border-[#d7ac3b]/25 bg-linear-to-br from-[#fffdf7] via-[#fffaf0] to-[#f8efd9] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_5px_25px_rgba(180,135,35,0.08)]"
                            >
                                <div className="relative h-28 w-24 shrink-0 overflow-hidden rounded-xl border border-[#d7ac3b]/15 bg-[#f5e9cc]">
                                    {priced?.image ? (
                                        <Image src={priced.image} alt={name} fill sizes="96px" className="object-cover" />
                                    ) : (
                                        <div className="flex h-full items-center justify-center text-[#b58b2b]/60">
                                            <ImageOff className="h-6 w-6" />
                                        </div>
                                    )}
                                </div>

                                <div className="flex min-w-0 flex-1 flex-col">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            {priced?.productSlug ? (
                                                <Link href={`/product/${priced.productSlug}`} className="line-clamp-2 font-semibold text-[#493b25] hover:text-[#c2972b]">
                                                    {name}
                                                </Link>
                                            ) : (
                                                <p className="font-semibold text-[#493b25]">{name}</p>
                                            )}
                                            {priced?.options && Object.keys(priced.options).length > 0 && (
                                                <p className="mt-1 text-xs text-[#766039]">
                                                    {Object.entries(priced.options)
                                                        .map(([k, v]) => `${t.product.options[k] ?? k}: ${v}`)
                                                        .join(" · ")}
                                                </p>
                                            )}
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => remove(line.variantId)}
                                            aria-label={t.cart.remove}
                                            title={t.cart.remove}
                                            className="shrink-0 rounded-full p-2 text-[#9b8c72] transition hover:bg-white/80 hover:text-red-700 active:scale-95"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </button>
                                    </div>

                                    {unavailable && <p className="mt-2 text-xs font-semibold text-red-700">{t.cart.unavailableItem}</p>}
                                    {outOfStock && (
                                        <p className="mt-2 text-xs font-semibold text-red-700">
                                            {priced.available === 0 ? t.cart.outOfStock : t.cart.onlyLeft(priced.available)}
                                        </p>
                                    )}

                                    <div className="mt-auto flex items-end justify-between pt-3">
                                        <div className="flex items-center rounded-xl border border-[#d7ac3b]/30 bg-white/70">
                                            <button
                                                type="button"
                                                onClick={() => setQuantity(line.variantId, line.quantity - 1)}
                                                disabled={line.quantity <= 1}
                                                aria-label="-"
                                                className="px-2.5 py-1.5 text-[#766039] transition hover:text-[#c2972b] disabled:opacity-40"
                                            >
                                                <Minus className="h-3.5 w-3.5" />
                                            </button>
                                            <span className="w-8 text-center text-sm font-semibold text-[#493b25]">{line.quantity}</span>
                                            <button
                                                type="button"
                                                onClick={() => setQuantity(line.variantId, line.quantity + 1)}
                                                disabled={line.quantity >= max}
                                                aria-label="+"
                                                className="px-2.5 py-1.5 text-[#766039] transition hover:text-[#c2972b] disabled:opacity-40"
                                            >
                                                <Plus className="h-3.5 w-3.5" />
                                            </button>
                                        </div>

                                        {priced?.finalPrice !== undefined && (
                                            <div className="text-right">
                                                <p className="font-bold text-[#a77b20]">{formatPrice(priced.finalPrice * line.quantity)}</p>
                                                {priced.unitPrice !== undefined && priced.unitPrice > priced.finalPrice && (
                                                    <p className="text-xs text-[#9b8c72] line-through">
                                                        {formatPrice(priced.unitPrice * line.quantity)}
                                                    </p>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </li>
                        );
                    })}
                </ul>

                {/* Summary */}
                <aside className="h-fit rounded-2xl border border-[#d7ac3b]/25 bg-linear-to-br from-[#fffdf7] via-[#fffaf0] to-[#f8efd9] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_5px_25px_rgba(180,135,35,0.08)] lg:sticky lg:top-28">
                    <h2 className="mb-4 text-lg font-bold text-[#493b25]">{t.cart.orderSummary}</h2>

                    {cart && (
                        <dl className="space-y-3 text-sm text-[#766039]">
                            <div className="flex justify-between">
                                <dt>{t.cart.subtotal}</dt>
                                <dd>{formatPrice(cart.subtotal)}</dd>
                            </div>
                            {cart.itemDiscount > 0 && (
                                <div className="flex justify-between text-green-700">
                                    <dt>{t.cart.discount}</dt>
                                    <dd>-{formatPrice(cart.itemDiscount)}</dd>
                                </div>
                            )}
                            <div className="flex justify-between">
                                <dt>{t.cart.delivery}</dt>
                                <dd>{formatPrice(cart.deliveryEstimate)}</dd>
                            </div>
                            <div className="flex justify-between border-t border-[#d7ac3b]/25 pt-3 text-base font-bold text-[#493b25]">
                                <dt>{t.cart.grandTotal}</dt>
                                <dd>{formatPrice(cart.grandTotal)}</dd>
                            </div>
                        </dl>
                    )}
                    <p className="mt-3 text-xs text-[#766039]/80">{t.cart.deliveryNote}</p>

                    {cart && cart.minOrderAmount > 0 && cart.subtotal - cart.itemDiscount < cart.minOrderAmount && (
                        <p className="mt-3 text-xs font-semibold text-red-700">
                            {t.cart.minOrder(formatPrice(cart.minOrderAmount))}
                        </p>
                    )}

                    {cart?.ok ? (
                        <Link
                            href="/checkout"
                            className="mt-5 block rounded-xl bg-linear-to-r from-[#c2972b] to-[#e6c66f] px-5 py-3 text-center text-sm font-semibold text-white shadow-[0_3px_12px_rgba(180,135,35,0.18)] transition-all hover:from-[#b58b2b] hover:to-[#d7ac3b] hover:shadow-[0_0_18px_rgba(215,172,59,0.35)] active:scale-95"
                        >
                            {t.cart.checkout}
                        </Link>
                    ) : (
                        <button
                            type="button"
                            disabled
                            className="mt-5 block w-full cursor-not-allowed rounded-xl bg-linear-to-r from-[#c2972b] to-[#e6c66f] px-5 py-3 text-center text-sm font-semibold text-white opacity-50"
                        >
                            {t.cart.checkout}
                        </button>
                    )}

                    <Link href="/shop" className="mt-4 block text-center text-sm font-semibold text-[#b58b2b] transition hover:text-[#c2972b]">
                        {t.cart.continueShopping}
                    </Link>
                </aside>
            </div>
        </section>
    );
}
