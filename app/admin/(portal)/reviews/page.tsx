import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import ConfirmButton from "@/components/admin/confirm-button";
import { deleteReview, setReviewStatus } from "@/lib/admin/misc-actions";
import type { RawSearchParams } from "@/lib/catalog/params";

const LABEL: Record<string, string> = { pending: "অপেক্ষমাণ", approved: "অনুমোদিত", rejected: "বাতিল" };
const STYLE: Record<string, string> = { pending: "bg-amber-100 text-amber-800", approved: "bg-green-100 text-green-800", rejected: "bg-gray-200 text-gray-700" };

type Row = {
    id: string;
    rating: number;
    comment: string | null;
    status: string;
    reviewer_name: string | null;
    created_at: string;
    products: { sku: string; product_translations: { locale: string; name: string }[] } | null;
};

const small = "rounded-lg border border-[#d7ac3b]/30 bg-white/70 px-2.5 py-1 text-xs font-semibold text-[#766039] transition hover:border-[#d7ac3b]/70 hover:text-[#c2972b] active:scale-95";

export default async function AdminReviews({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
    await requirePermission("reviews.view");
    const sp = await searchParams;
    const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
    const filter = ["pending", "approved", "rejected"].includes(one(sp.status) ?? "") ? (one(sp.status) as string) : "pending";

    const supabase = await createClient();
    const { data, error } = await supabase
        .from("reviews")
        .select("id, rating, comment, status, reviewer_name, created_at, products(sku, product_translations(locale, name))")
        .eq("status", filter)
        .order("created_at", { ascending: false })
        .limit(200);
    const rows = (data ?? []) as unknown as Row[];

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold sm:text-3xl">রিভিউ</h1>
            <div className="flex gap-2">
                {Object.entries(LABEL).map(([v, l]) => (
                    <Link key={v} href={`/admin/reviews?status=${v}`} className={`rounded-full border px-4 py-1.5 text-sm font-semibold ${filter === v ? "border-transparent bg-linear-to-r from-[#c2972b] to-[#e6c66f] text-white" : "border-[#d7ac3b]/30 bg-white/60 text-[#766039]"}`}>{l}</Link>
                ))}
            </div>
            {one(sp.saved) === "1" && <p role="status" className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">সেভ হয়েছে।</p>}
            {(error || one(sp.error)) && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">কাজটি করা যায়নি।</p>}

            {rows.length === 0 ? (
                <div className="rounded-2xl border border-[#d7ac3b]/25 bg-white/60 p-10 text-center text-sm text-[#766039]">কোনো রিভিউ নেই।</div>
            ) : (
                <ul className="space-y-3">
                    {rows.map((r) => (
                        <li key={r.id} className="rounded-2xl border border-[#d7ac3b]/25 bg-white/60 p-4 text-sm">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                    <p className="font-semibold">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)} · {r.reviewer_name ?? "Customer"}</p>
                                    <p className="text-xs text-[#766039]">
                                        {r.products?.product_translations.find((t) => t.locale === "bn")?.name || r.products?.product_translations[0]?.name || r.products?.sku} · {new Date(r.created_at).toLocaleDateString("bn-BD")}
                                    </p>
                                </div>
                                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STYLE[r.status]}`}>{LABEL[r.status]}</span>
                            </div>
                            {r.comment && <p className="mt-2 whitespace-pre-line text-[#766039]">{r.comment}</p>}
                            <div className="mt-3 flex flex-wrap gap-2">
                                {r.status !== "approved" && (
                                    <form action={setReviewStatus}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="status" value="approved" /><button type="submit" className={small}>অনুমোদন</button></form>
                                )}
                                {r.status !== "rejected" && (
                                    <form action={setReviewStatus}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="status" value="rejected" /><button type="submit" className={small}>বাতিল</button></form>
                                )}
                                <form action={deleteReview}>
                                    <input type="hidden" name="id" value={r.id} />
                                    <ConfirmButton message="এই রিভিউ মুছে ফেলবেন?" className="rounded-lg border border-red-200 bg-white/70 px-2.5 py-1 text-xs font-semibold text-red-700 transition hover:bg-red-50">মুছুন</ConfirmButton>
                                </form>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

// Private per-request page.
export const instant = false;
