"use client";

import { useActionState } from "react";
import { useLocale } from "@/lib/i18n/locale-provider";
import { trackOrder, type TrackState } from "@/lib/checkout/track";
import { formatPrice } from "@/lib/format";

const input =
    "w-full rounded-xl border border-[#d7ac3b]/30 bg-white/70 px-4 py-2.5 text-sm text-[#493b25] outline-none transition focus:border-[#d7ac3b] focus:ring-2 focus:ring-[#d7ac3b]/20";

const FLOW = ["pending", "confirmed", "processing", "shipped", "delivered"];

export default function TrackOrderForm({ initialOrder }: { initialOrder?: string }) {
    const { locale, t } = useLocale();
    const [state, formAction, pending] = useActionState<TrackState, FormData>(trackOrder, {});
    const order = state.order;

    return (
        <section className="mx-auto w-full max-w-2xl px-4 py-12">
            <div className="rounded-2xl border border-[#d7ac3b]/25 bg-linear-to-br from-[#fffdf7] via-[#fffaf0] to-[#f8efd9] p-7 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_5px_25px_rgba(180,135,35,0.08)]">
                <h1 className="text-2xl font-bold text-[#493b25]">{t.track.title}</h1>
                <p className="mt-2 text-sm text-[#766039]">{t.track.subtitle}</p>

                <form action={formAction} className="mt-6 grid gap-4 sm:grid-cols-2">
                    <label>
                        <span className="mb-1.5 block text-sm font-semibold text-[#493b25]">{t.track.orderNumber}</span>
                        <input name="orderNumber" required defaultValue={initialOrder} placeholder={t.track.orderPlaceholder} className={input} />
                    </label>
                    <label>
                        <span className="mb-1.5 block text-sm font-semibold text-[#493b25]">{t.track.phone}</span>
                        <input name="phone" type="tel" required inputMode="tel" className={input} />
                    </label>
                    <button
                        type="submit"
                        disabled={pending}
                        className="rounded-xl bg-linear-to-r from-[#c2972b] to-[#e6c66f] px-5 py-3 text-sm font-semibold text-white shadow-[0_3px_12px_rgba(180,135,35,0.18)] transition-all hover:shadow-[0_0_18px_rgba(215,172,59,0.35)] active:scale-95 disabled:cursor-wait disabled:opacity-60 sm:col-span-2"
                    >
                        {t.track.submit}
                    </button>
                </form>

                {state.error && (
                    <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                        {state.error === "notFound" ? t.track.notFound : state.error === "invalid" ? t.track.invalid : t.checkout.errors.generic}
                    </p>
                )}
            </div>

            {order && (
                <div className="mt-6 space-y-5 rounded-2xl border border-[#d7ac3b]/25 bg-white/60 p-6 text-sm text-[#766039]">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="text-lg font-bold text-[#493b25]">{order.order_number}</p>
                        <span className="rounded-full bg-linear-to-r from-[#c2972b] to-[#e6c66f] px-4 py-1 text-xs font-bold text-white">
                            {t.orders.status[order.status] ?? order.status}
                        </span>
                    </div>

                    {FLOW.includes(order.status) && (
                        <ol className="flex items-center justify-between gap-1" aria-label={t.track.timeline}>
                            {FLOW.map((step, i) => {
                                const reached = FLOW.indexOf(order.status) >= i;
                                return (
                                    <li key={step} className="flex flex-1 flex-col items-center gap-1 text-center">
                                        <span className={`h-3 w-3 rounded-full ${reached ? "bg-[#c2972b]" : "bg-[#d7ac3b]/25"}`} />
                                        <span className={`text-[10px] sm:text-xs ${reached ? "font-semibold text-[#493b25]" : ""}`}>
                                            {t.orders.status[step]}
                                        </span>
                                    </li>
                                );
                            })}
                        </ol>
                    )}

                    <dl className="grid gap-2 sm:grid-cols-2">
                        <div><dt className="text-xs">{t.track.payment}</dt><dd className="font-semibold text-[#493b25]">{t.orders.paymentMethod[order.payment_method] ?? order.payment_method} · {t.orders.paymentStatus[order.payment_status] ?? order.payment_status}</dd></div>
                        <div><dt className="text-xs">{t.track.total}</dt><dd className="font-semibold text-[#a77b20]">{formatPrice(Number(order.grand_total))}</dd></div>
                        {order.courier_name && <div><dt className="text-xs">{t.track.courier}</dt><dd className="font-semibold text-[#493b25]">{order.courier_name}</dd></div>}
                        {order.tracking_id && <div><dt className="text-xs">{t.track.trackingId}</dt><dd className="break-all font-semibold text-[#493b25]">
                                        {order.tracking_id.startsWith("https://") ? (
                                            <a href={order.tracking_id} target="_blank" rel="noopener noreferrer" className="text-[#b58b2b] underline">
                                                {locale === "bn" ? "কুরিয়ারে পার্সেল দেখুন" : "Track with courier"}
                                            </a>
                                        ) : (
                                            order.tracking_id
                                        )}
                                    </dd></div>}
                    </dl>

                    <div>
                        <h2 className="mb-2 font-bold text-[#493b25]">{t.track.items}</h2>
                        <ul className="divide-y divide-[#d7ac3b]/15">
                            {order.items.map((item, i) => (
                                <li key={i} className="flex justify-between gap-3 py-2">
                                    <span className="min-w-0">
                                        {(locale === "bn" ? item.name_bn || item.name_en : item.name_en || item.name_bn) ?? ""} × {item.quantity}
                                        {Object.keys(item.options ?? {}).length > 0 && (
                                            <span className="block text-xs">{Object.values(item.options).join(" · ")}</span>
                                        )}
                                    </span>
                                    <span className="shrink-0">{formatPrice(Number(item.line_total))}</span>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {order.history.length > 0 && (
                        <div>
                            <h2 className="mb-2 font-bold text-[#493b25]">{t.track.timeline}</h2>
                            <ul className="space-y-1">
                                {order.history.map((h, i) => (
                                    <li key={i} className="flex justify-between gap-3">
                                        <span>{t.orders.status[h.status] ?? h.status}</span>
                                        <span className="text-xs">{new Date(h.at).toLocaleString(locale === "bn" ? "bn-BD" : "en-GB")}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>
            )}
        </section>
    );
}
