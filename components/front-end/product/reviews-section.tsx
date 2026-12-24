"use client";

import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { Star } from "lucide-react";
import { useLocale } from "@/lib/i18n/locale-provider";
import { getReviewState, submitReview, type ReviewState, type SubmitReviewState } from "@/lib/reviews/actions";
import type { CatalogReview } from "@/lib/catalog/queries";

function Stars({ value }: { value: number }) {
    return (
        <span className="flex" aria-label={`${value}/5`}>
            {[1, 2, 3, 4, 5].map((n) => (
                <Star key={n} className={`h-4 w-4 ${n <= value ? "fill-[#d7ac3b] text-[#d7ac3b]" : "text-[#d7ac3b]/30"}`} />
            ))}
        </span>
    );
}

export default function ReviewsSection({ productId, reviews }: { productId: string; reviews: CatalogReview[] }) {
    const { locale, t } = useLocale();
    const [state, setState] = useState<ReviewState | null>(null);
    const [result, action, pending] = useActionState<SubmitReviewState, FormData>(submitReview, {});
    const [rating, setRating] = useState(5);

    useEffect(() => {
        let cancelled = false;
        getReviewState(productId).then((s) => !cancelled && setState(s)).catch(() => undefined);
        return () => {
            cancelled = true;
        };
    }, [productId, result.status]);

    return (
        <section className="mx-auto w-full max-w-7xl px-4 pb-12 sm:px-6 lg:px-8">
            <h2 className="mb-6 text-2xl font-bold text-[#493b25]">{t.reviews.title}</h2>

            {reviews.length === 0 ? (
                <p className="text-sm text-[#766039]">{t.reviews.none}</p>
            ) : (
                <ul className="space-y-4">
                    {reviews.map((r) => (
                        <li key={r.id} className="rounded-2xl border border-[#d7ac3b]/25 bg-white/60 p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-3">
                                    <Stars value={r.rating} />
                                    <span className="text-sm font-semibold text-[#493b25]">{r.reviewerName}</span>
                                </div>
                                <span className="text-xs text-[#766039]">{t.reviews.verified} · {new Date(r.createdAt).toLocaleDateString(locale === "bn" ? "bn-BD" : "en-GB")}</span>
                            </div>
                            {r.comment && <p className="mt-2 whitespace-pre-line text-sm text-[#766039]">{r.comment}</p>}
                        </li>
                    ))}
                </ul>
            )}

            <div className="mt-8 rounded-2xl border border-[#d7ac3b]/25 bg-linear-to-br from-[#fffdf7] via-[#fffaf0] to-[#f8efd9] p-5">
                <h3 className="mb-3 font-bold text-[#493b25]">{t.reviews.write}</h3>

                {result.status === "ok" ? (
                    <p role="status" className="text-sm font-semibold text-green-700">{t.reviews.thanks}</p>
                ) : state === null ? null : !state.loggedIn ? (
                    <Link href={`/login?next=${encodeURIComponent(typeof window === "undefined" ? "/" : window.location.pathname)}`} className="text-sm font-semibold text-[#b58b2b] hover:text-[#c2972b]">{t.reviews.loginToReview}</Link>
                ) : state.reviewed || result.status === "already" ? (
                    <p className="text-sm text-[#766039]">{t.reviews.already}</p>
                ) : !state.eligible ? (
                    <p className="text-sm text-[#766039]">{t.reviews.onlyBuyers}</p>
                ) : (
                    <form action={action} className="space-y-4">
                        <input type="hidden" name="productId" value={productId} />
                        <input type="hidden" name="rating" value={rating} />
                        <div>
                            <span className="mb-1.5 block text-sm font-semibold text-[#493b25]">{t.reviews.rating}</span>
                            <div className="flex gap-1">
                                {[1, 2, 3, 4, 5].map((n) => (
                                    <button key={n} type="button" onClick={() => setRating(n)} aria-label={`${n}`} aria-pressed={rating === n} className="rounded p-0.5 transition active:scale-90">
                                        <Star className={`h-7 w-7 ${n <= rating ? "fill-[#d7ac3b] text-[#d7ac3b]" : "text-[#d7ac3b]/30"}`} />
                                    </button>
                                ))}
                            </div>
                        </div>
                        <label className="block">
                            <span className="mb-1.5 block text-sm font-semibold text-[#493b25]">{t.reviews.comment}</span>
                            <textarea name="comment" rows={4} maxLength={2000} className="w-full rounded-xl border border-[#d7ac3b]/30 bg-white/70 px-3 py-2 text-sm text-[#493b25] outline-none focus:border-[#d7ac3b] focus:ring-2 focus:ring-[#d7ac3b]/20" />
                        </label>
                        {(result.status === "failed" || result.status === "notAllowed") && <p role="alert" className="text-sm text-red-700">{t.reviews.failed}</p>}
                        <button type="submit" disabled={pending} className="rounded-xl bg-linear-to-r from-[#c2972b] to-[#e6c66f] px-6 py-2.5 text-sm font-semibold text-white shadow-[0_3px_12px_rgba(180,135,35,0.18)] transition-all hover:shadow-[0_0_18px_rgba(215,172,59,0.35)] active:scale-95 disabled:cursor-wait disabled:opacity-60">
                            {t.reviews.submit}
                        </button>
                    </form>
                )}
            </div>
        </section>
    );
}
