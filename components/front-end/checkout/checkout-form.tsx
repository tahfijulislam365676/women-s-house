"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useLocale } from "@/lib/i18n/locale-provider";
import { useCart } from "@/lib/cart/cart-store";
import { priceCart, type PricedCart } from "@/lib/cart/actions";
import { placeOrder, type CheckoutState } from "@/lib/checkout/actions";
import type { ManualMethod } from "@/lib/payments/manual";
import { DISTRICTS } from "@/lib/checkout/districts";
import { pick } from "@/lib/catalog/types";
import { formatPrice } from "@/lib/format";
import EmptyState from "@/components/front-end/shared/empty-state";

const input =
    "w-full rounded-xl border border-[#d7ac3b]/30 bg-white/70 px-4 py-2.5 text-sm text-[#493b25] outline-none transition focus:border-[#d7ac3b] focus:ring-2 focus:ring-[#d7ac3b]/20";
const card =
    "rounded-2xl border border-[#d7ac3b]/25 bg-linear-to-br from-[#fffdf7] via-[#fffaf0] to-[#f8efd9] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_5px_25px_rgba(180,135,35,0.08)]";

export default function CheckoutForm({ methods, online }: { methods: ManualMethod[]; online: { id: string; label: string }[] }) {
    const [district, setDistrict] = useState("");
    const [method, setMethod] = useState("cod");
    const { locale, t } = useLocale();
    const { lines } = useCart();
    const [state, formAction, pending] = useActionState<CheckoutState, FormData>(placeOrder, {});
    const [loaded, setLoaded] = useState<{ key: string; cart: PricedCart | null } | null>(null);
    const keyRef = useRef<string | null>(null);

    const key = lines.map((l) => `${l.variantId}:${l.quantity}`).join("|");

    useEffect(() => {
        if (!key) return;
        let cancelled = false;
        priceCart(lines)
            .then((cart) => !cancelled && setLoaded({ key, cart }))
            .catch(() => !cancelled && setLoaded({ key, cart: null }));
        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]);

    if (lines.length === 0) {
        return (
            <section className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
                <EmptyState title={t.checkout.emptyTitle} actionHref="/cart" actionLabel={t.checkout.backToCart} />
            </section>
        );
    }

    const cart = loaded && loaded.key === key ? loaded.cart : null;

    const delivery =
        cart && cart.deliveryEstimate > 0 ? (cart.zones.find((z) => z.districts.includes(district))?.charge ?? cart.deliveryEstimate) : 0;
    const total = cart ? cart.grandTotal - cart.deliveryEstimate + delivery : 0;
    const selected = methods.find((m) => m.id === method);

    function submit(formData: FormData) {
        // One key per checkout attempt: a double click or retry can never create two orders.
        keyRef.current ??= crypto.randomUUID();
        formData.set("idempotencyKey", keyRef.current);
        formData.set("items", JSON.stringify(lines));
        formAction(formData);
    }

    return (
        <section className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
            <h1 className="mb-8 text-3xl font-bold text-[#493b25] sm:text-4xl">{t.checkout.title}</h1>

            <form
                // onSubmit instead of action: React clears an action form afterwards, even on errors.
                onSubmit={(event) => {
                    event.preventDefault();
                    const data = new FormData(event.currentTarget);
                    startTransition(() => submit(data));
                }}
                className="grid gap-8 lg:grid-cols-[1fr_380px]">
                <div className="space-y-6">
                    <div className={card}>
                        <h2 className="mb-4 font-bold text-[#493b25]">{t.checkout.contact}</h2>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <label>
                                <span className="mb-1.5 block text-sm font-semibold text-[#493b25]">{t.checkout.name}</span>
                                <input name="name" required maxLength={80} autoComplete="name" className={input} />
                            </label>
                            <label>
                                <span className="mb-1.5 block text-sm font-semibold text-[#493b25]">{t.checkout.phone}</span>
                                <input name="phone" type="tel" required inputMode="tel" autoComplete="tel" placeholder={t.checkout.phoneHint} className={input} />
                            </label>
                            <label className="sm:col-span-2">
                                <span className="mb-1.5 block text-sm font-semibold text-[#493b25]">{t.checkout.email}</span>
                                <input name="email" type="email" autoComplete="email" className={input} />
                            </label>
                        </div>
                    </div>

                    <div className={card}>
                        <h2 className="mb-4 font-bold text-[#493b25]">{t.checkout.delivery}</h2>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <label>
                                <span className="mb-1.5 block text-sm font-semibold text-[#493b25]">{t.checkout.district}</span>
                                <select name="district" required value={district} onChange={(e) => setDistrict(e.target.value)} className={input}>
                                    <option value="" disabled>{t.checkout.selectDistrict}</option>
                                    {DISTRICTS.map((d) => (
                                        <option key={d.value} value={d.value}>
                                            {locale === "bn" ? d.bn : d.value}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            <label>
                                <span className="mb-1.5 block text-sm font-semibold text-[#493b25]">{t.checkout.area}</span>
                                <input name="area" maxLength={100} className={input} />
                            </label>
                            <label className="sm:col-span-2">
                                <span className="mb-1.5 block text-sm font-semibold text-[#493b25]">{t.checkout.address}</span>
                                <textarea name="address" required minLength={8} maxLength={300} rows={3} autoComplete="street-address" className={input} />
                            </label>
                            <label className="sm:col-span-2">
                                <span className="mb-1.5 block text-sm font-semibold text-[#493b25]">{t.checkout.note}</span>
                                <textarea name="note" maxLength={300} rows={2} className={input} />
                            </label>
                        </div>
                    </div>

                    <div className={card}>
                        <h2 className="mb-4 font-bold text-[#493b25]">{t.checkout.payment}</h2>
                        <div className="space-y-3 text-sm">
                            {[{ id: "cod", label: t.checkout.cod, hint: t.checkout.codHint }, ...online.map((g) => ({ ...g, hint: "Online payment" })), ...methods.map((m) => ({ id: m.id, label: m.label, hint: m.account }))].map((o) => (
                                <label key={o.id} className={`flex cursor-pointer items-start gap-3 rounded-xl border bg-white/70 p-4 ${method === o.id ? "border-[#c2972b]" : "border-[#d7ac3b]/30"}`}>
                                    <input type="radio" name="paymentMethod" value={o.id} checked={method === o.id} onChange={() => setMethod(o.id)} className="mt-1 accent-[#c2972b]" />
                                    <span>
                                        <span className="block font-semibold text-[#493b25]">{o.label}</span>
                                        <span className="text-[#766039]">{o.hint}</span>
                                    </span>
                                </label>
                            ))}
                            {selected && (
                                <div className="space-y-3 rounded-xl border border-[#d7ac3b]/30 bg-white/70 p-4">
                                    <p className="text-[#493b25]">
                                        {locale === "bn" ? "এই নম্বরে টাকা পাঠান" : "Send the money to"}: <strong>{selected.account}</strong> ({formatPrice(total)})
                                    </p>
                                    {selected.instructions && <p className="text-[#766039]">{selected.instructions}</p>}
                                    <input name="senderNumber" required maxLength={40} placeholder={locale === "bn" ? "যে নম্বর বা অ্যাকাউন্ট থেকে পাঠালেন" : "Number or account you sent from"} className={input} />
                                    <input name="trxId" required minLength={6} maxLength={40} placeholder="Transaction ID" className={input} />
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <aside className={`${card} h-fit lg:sticky lg:top-28`}>
                    <h2 className="mb-4 text-lg font-bold text-[#493b25]">{t.checkout.summary}</h2>

                    <ul className="mb-4 space-y-2 text-sm text-[#766039]">
                        {cart?.lines.map((l) => (
                            <li key={l.variantId} className="flex justify-between gap-3">
                                <span className="min-w-0 truncate">
                                    {l.name ? pick(l.name, locale) : "…"} × {l.quantity}
                                </span>
                                {l.finalPrice !== undefined && (
                                    <span className="shrink-0">{formatPrice(l.finalPrice * l.quantity)}</span>
                                )}
                            </li>
                        ))}
                    </ul>

                    {cart && (
                        <dl className="space-y-2 border-t border-[#d7ac3b]/25 pt-3 text-sm text-[#766039]">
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
                                <dd>{formatPrice(delivery)}</dd>
                            </div>
                            <div className="flex justify-between border-t border-[#d7ac3b]/25 pt-3 text-base font-bold text-[#493b25]">
                                <dt>{t.checkout.total}</dt>
                                <dd>{formatPrice(total)}</dd>
                            </div>
                        </dl>
                    )}
                    <p className="mt-3 text-xs text-[#766039]/80">{t.checkout.deliveryNote}</p>

                    <label className="mt-4 block">
                        <span className="mb-1.5 block text-sm font-semibold text-[#493b25]">{t.checkout.coupon}</span>
                        <input name="coupon" maxLength={40} autoCapitalize="characters" className={input} />
                    </label>

                    {state.error && (
                        <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                            {t.checkout.errors[state.error] ?? t.checkout.errors.generic}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={pending || !cart?.ok}
                        className="mt-5 w-full rounded-xl bg-linear-to-r from-[#c2972b] to-[#e6c66f] px-5 py-3 text-sm font-semibold text-white shadow-[0_3px_12px_rgba(180,135,35,0.18)] transition-all hover:from-[#b58b2b] hover:to-[#d7ac3b] hover:shadow-[0_0_18px_rgba(215,172,59,0.35)] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {pending ? t.checkout.placing : t.checkout.placeOrder}
                    </button>
                    <Link href="/cart" className="mt-4 block text-center text-sm font-semibold text-[#b58b2b] transition hover:text-[#c2972b]">
                        {t.checkout.backToCart}
                    </Link>
                </aside>
            </form>
        </section>
    );
}
