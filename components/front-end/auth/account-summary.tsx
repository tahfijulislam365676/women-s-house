"use client";

import Link from "next/link";
import { useLocale } from "@/lib/i18n/locale-provider";
import { logout } from "@/lib/auth/actions";
import { cancelMyOrder } from "@/lib/checkout/customer-actions";
import { formatPrice } from "@/lib/format";
import AccountNav from "@/components/front-end/account/account-nav";

export type AccountOrder = {
    id: string;
    order_number: string;
    status: string;
    payment_status: string;
    grand_total: number;
    placed_at: string;
};

export default function AccountSummary({
    name,
    email,
    isAdmin,
    orders,
}: {
    name: string | null;
    email: string | null;
    isAdmin: boolean;
    orders: AccountOrder[];
}) {
    const { locale, t } = useLocale();

    return (
        <section className="mx-auto w-full max-w-5xl space-y-6 px-4 py-10">
            <AccountNav />
            <div className="rounded-2xl border border-[#d7ac3b]/25 bg-linear-to-br from-[#fffdf7] via-[#fffaf0] to-[#f8efd9] flex flex-wrap items-center justify-between gap-4 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_5px_25px_rgba(180,135,35,0.08)]">
                <div>
                    <h1 className="text-xl font-bold text-[#493b25]">{t.auth.accountTitle}</h1>
                    <p className="mt-1 text-sm text-[#493b25]">{t.auth.welcome(name ?? t.auth.guestName)}</p>
                    {email && <p className="text-sm text-[#766039]">{email}</p>}
                </div>

                <div className="flex flex-wrap gap-3">
                    {isAdmin && (
                        <Link
                            href="/admin"
                            className="rounded-xl bg-linear-to-r from-[#c2972b] to-[#e6c66f] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_3px_12px_rgba(180,135,35,0.18)] transition-all hover:shadow-[0_0_18px_rgba(215,172,59,0.35)] active:scale-95"
                        >
                            {t.auth.adminPanel}
                        </Link>
                    )}
                    <form action={logout}>
                        <button
                            type="submit"
                            className="rounded-xl border border-[#d7ac3b]/40 bg-white/60 px-5 py-2.5 text-sm font-semibold text-[#766039] transition hover:border-[#d7ac3b]/70 hover:text-[#c2972b] active:scale-95"
                        >
                            {t.auth.signOut}
                        </button>
                    </form>
                </div>
            </div>

            <div className="rounded-2xl border border-[#d7ac3b]/25 bg-white/60 p-6">
                <h2 className="mb-4 text-lg font-bold text-[#493b25]">{t.orders.myOrders}</h2>
                {orders.length === 0 ? (
                    <p className="text-sm text-[#766039]">{t.orders.none}</p>
                ) : (
                    <ul className="divide-y divide-[#d7ac3b]/15 text-sm">
                        {orders.map((o) => (
                            <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                                <div>
                                    <p className="font-semibold text-[#493b25]">{o.order_number}</p>
                                    <p className="text-xs text-[#766039]">
                                        {new Date(o.placed_at).toLocaleDateString(locale === "bn" ? "bn-BD" : "en-GB")}
                                    </p>
                                </div>
                                <div className="text-right">
                                    <p className="font-semibold text-[#a77b20]">{formatPrice(Number(o.grand_total))}</p>
                                    <p className="text-xs text-[#766039]">{t.orders.status[o.status] ?? o.status}</p>
                                </div>
                                <div className="flex gap-2">
                                    <Link
                                        href={`/track-order?order=${encodeURIComponent(o.order_number)}`}
                                        className="rounded-lg border border-[#d7ac3b]/30 bg-white/70 px-3 py-1.5 text-xs font-semibold text-[#766039] transition hover:border-[#d7ac3b]/70 hover:text-[#c2972b]"
                                    >
                                        {t.track.submit}
                                    </Link>
                                    {(o.status === "pending" || o.status === "confirmed") && (
                                        <form action={cancelMyOrder}>
                                            <input type="hidden" name="id" value={o.id} />
                                            <button
                                                type="submit"
                                                onClick={(e) => {
                                                    if (!window.confirm(t.orders.cancelConfirm)) e.preventDefault();
                                                }}
                                                className="rounded-lg border border-red-200 bg-white/70 px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-50"
                                            >
                                                {t.orders.cancel}
                                            </button>
                                        </form>
                                    )}
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </section>
    );
}
