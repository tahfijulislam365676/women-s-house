"use client";

import { useEffect } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { useLocale } from "@/lib/i18n/locale-provider";
import { useCart } from "@/lib/cart/cart-store";

export default function Confirmation({ orderNumber }: { orderNumber: string }) {
    const { t } = useLocale();
    const { clear } = useCart();

    // The order is placed, so the cart is emptied.
    useEffect(() => {
        clear();
    }, [clear]);

    return (
        <section className="mx-auto w-full max-w-xl px-4 py-14">
            <div className="rounded-2xl border border-[#d7ac3b]/25 bg-linear-to-br from-[#fffdf7] via-[#fffaf0] to-[#f8efd9] p-8 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_5px_25px_rgba(180,135,35,0.08)]">
                <CheckCircle2 className="mx-auto h-12 w-12 text-green-600" />
                <h1 className="mt-4 text-2xl font-bold text-[#493b25]">{t.confirmation.title}</h1>
                <p className="mt-5 text-sm text-[#766039]">{t.confirmation.orderNumber}</p>
                <p className="mt-1 text-3xl font-bold tracking-wide text-[#a77b20]">{orderNumber}</p>
                <p className="mt-4 text-sm text-[#766039]">{t.confirmation.text}</p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                    <Link
                        href={`/track-order?order=${encodeURIComponent(orderNumber)}`}
                        className="rounded-xl bg-linear-to-r from-[#c2972b] to-[#e6c66f] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_3px_12px_rgba(180,135,35,0.18)] transition-all hover:shadow-[0_0_18px_rgba(215,172,59,0.35)] active:scale-95"
                    >
                        {t.confirmation.track}
                    </Link>
                    <Link
                        href="/shop"
                        className="rounded-xl border border-[#d7ac3b]/40 bg-white/60 px-5 py-2.5 text-sm font-semibold text-[#766039] transition hover:border-[#d7ac3b]/70 hover:text-[#c2972b] active:scale-95"
                    >
                        {t.confirmation.continueShopping}
                    </Link>
                </div>
            </div>
        </section>
    );
}
