"use client";

import { useActionState } from "react";
import { useLocale } from "@/lib/i18n/locale-provider";
import { subscribeNewsletter, unsubscribeNewsletter, type NewsletterState } from "@/lib/newsletter/actions";

export default function NewsletterSection({ mode = "subscribe" }: { mode?: "subscribe" | "unsubscribe" }) {
    const { t } = useLocale();
    const unsub = mode === "unsubscribe";
    const [state, action, pending] = useActionState<NewsletterState, FormData>(unsub ? unsubscribeNewsletter : subscribeNewsletter, {});

    return (
        <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
            <div className="rounded-2xl border border-[#d7ac3b]/25 bg-linear-to-br from-[#fffdf7] via-[#fffaf0] to-[#f8efd9] px-6 py-10 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_5px_25px_rgba(180,135,35,0.08)]">
                <h2 className="text-2xl font-bold text-[#493b25]">{unsub ? t.site.unsubscribeTitle : t.site.newsletterTitle}</h2>
                {!unsub && <p className="mt-2 text-sm text-[#766039]">{t.site.newsletterText}</p>}

                <form action={action} className="mx-auto mt-6 flex max-w-md flex-col gap-3 sm:flex-row">
                    {/* Honeypot: hidden from people, bots tend to fill it */}
                    <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-2499.75 h-0 w-0 opacity-0" />
                    <input
                        name="email"
                        type="email"
                        required
                        autoComplete="email"
                        placeholder={t.site.newsletterPlaceholder}
                        aria-label={t.site.newsletterPlaceholder}
                        className="min-w-0 flex-1 rounded-xl border border-[#d7ac3b]/30 bg-white/70 px-4 py-2.5 text-sm text-[#493b25] outline-none transition focus:border-[#d7ac3b] focus:ring-2 focus:ring-[#d7ac3b]/20"
                    />
                    <button
                        type="submit"
                        disabled={pending}
                        className="rounded-xl bg-linear-to-r from-[#c2972b] to-[#e6c66f] px-6 py-2.5 text-sm font-semibold text-white shadow-[0_3px_12px_rgba(180,135,35,0.18)] transition-all hover:shadow-[0_0_18px_rgba(215,172,59,0.35)] active:scale-95 disabled:cursor-wait disabled:opacity-60"
                    >
                        {unsub ? t.site.unsubscribeButton : t.site.newsletterButton}
                    </button>
                </form>

                {state.status === "ok" && <p role="status" className="mt-4 text-sm font-semibold text-green-700">{unsub ? t.site.unsubscribed : t.site.newsletterThanks}</p>}
                {state.status === "invalid" && <p role="alert" className="mt-4 text-sm text-red-700">{t.site.newsletterInvalid}</p>}
                {state.status === "failed" && <p role="alert" className="mt-4 text-sm text-red-700">{t.site.newsletterFailed}</p>}
            </div>
        </section>
    );
}
