import { requirePermission } from "@/lib/auth/session";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/format";
import ConfirmButton from "@/components/admin/confirm-button";
import { deleteCoupon } from "@/lib/admin/coupon-actions";
import type { RawSearchParams } from "@/lib/catalog/params";

type Row = {
    id: string;
    code: string;
    discount_type: "percentage" | "fixed";
    discount_value: number;
    min_purchase: number;
    expires_at: string | null;
    usage_limit: number | null;
    used_count: number;
    is_active: boolean;
};

export default async function AdminCoupons({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
    await requirePermission("coupons.manage");
    const sp = await searchParams;
    const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
    const saved = one(sp.saved) === "1";
    const error = one(sp.error) === "used"
        ? "এই কুপন আগে অর্ডারে ব্যবহার হয়েছে, তাই মোছা যাবে না। এটাকে নিষ্ক্রিয় করে দিন।"
        : one(sp.error) ? "মোছা যায়নি।" : "";

    const supabase = await createClient();
    const { data } = await supabase
        .from("coupons")
        .select("id, code, discount_type, discount_value, min_purchase, expires_at, usage_limit, used_count, is_active")
        .order("created_at", { ascending: false });
    const rows = (data ?? []) as Row[];

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-2xl font-bold sm:text-3xl">কুপন</h1>
                <Link href="/admin/coupons/new" className="rounded-xl bg-linear-to-r from-[#c2972b] to-[#e6c66f] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_3px_12px_rgba(180,135,35,0.18)] transition-all hover:shadow-[0_0_18px_rgba(215,172,59,0.35)] active:scale-95">নতুন কুপন</Link>
            </div>
            {saved && <p role="status" className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">সেভ হয়েছে।</p>}
            {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}

            {rows.length === 0 ? (
                <div className="rounded-2xl border border-[#d7ac3b]/25 bg-white/60 p-10 text-center text-sm text-[#766039]">এখনও কোনো কুপন নেই।</div>
            ) : (
                <div className="overflow-x-auto rounded-2xl border border-[#d7ac3b]/25 bg-white/60">
                    <table className="w-full min-w-170 text-left text-sm">
                        <thead className="border-b border-[#d7ac3b]/20 text-xs text-[#766039]">
                            <tr><th className="px-4 py-3">কোড</th><th className="px-4 py-3">ছাড়</th><th className="px-4 py-3">ব্যবহার</th><th className="px-4 py-3">মেয়াদ</th><th className="px-4 py-3">অবস্থা</th><th className="px-4 py-3">কাজ</th></tr>
                        </thead>
                        <tbody className="divide-y divide-[#d7ac3b]/15">
                            {rows.map((c) => {
                                const expired = c.expires_at && new Date(c.expires_at) < new Date();
                                return (
                                    <tr key={c.id}>
                                        <td className="px-4 py-3 font-semibold">{c.code}</td>
                                        <td className="px-4 py-3">
                                            {c.discount_type === "percentage" ? `${Number(c.discount_value)}%` : formatPrice(Number(c.discount_value))}
                                            {Number(c.min_purchase) > 0 && <span className="block text-xs text-[#766039]">ন্যূনতম {formatPrice(Number(c.min_purchase))}</span>}
                                        </td>
                                        <td className="px-4 py-3">{c.used_count}{c.usage_limit ? ` / ${c.usage_limit}` : ""}</td>
                                        <td className="px-4 py-3 text-xs">{c.expires_at ? new Date(c.expires_at).toLocaleDateString("bn-BD") : "সীমাহীন"}</td>
                                        <td className="px-4 py-3">
                                            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${c.is_active && !expired ? "bg-green-100 text-green-800" : "bg-gray-200 text-gray-700"}`}>{expired ? "মেয়াদ শেষ" : c.is_active ? "সক্রিয়" : "নিষ্ক্রিয়"}</span>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex gap-1.5">
                                                <Link href={`/admin/coupons/${c.id}`} className="rounded-lg border border-[#d7ac3b]/30 bg-white/70 px-2.5 py-1 text-xs font-semibold text-[#766039] transition hover:border-[#d7ac3b]/70 hover:text-[#c2972b]">সম্পাদনা</Link>
                                                <form action={deleteCoupon}>
                                                    <input type="hidden" name="id" value={c.id} />
                                                    <ConfirmButton message="এই কুপন মুছে ফেলবেন?" className="rounded-lg border border-red-200 bg-white/70 px-2.5 py-1 text-xs font-semibold text-red-700 transition hover:bg-red-50">মুছুন</ConfirmButton>
                                                </form>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}

// Private per-request page.
export const instant = false;
