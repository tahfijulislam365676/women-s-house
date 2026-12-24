import { requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { setSubscriberActive } from "@/lib/admin/misc-actions";
import type { RawSearchParams } from "@/lib/catalog/params";

type Sub = { id: string; email: string; is_active: boolean; subscribed_at: string };

export default async function AdminNewsletter({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
    await requirePermission("newsletter.manage");
    const sp = await searchParams;
    const saved = (Array.isArray(sp.saved) ? sp.saved[0] : sp.saved) === "1";

    const supabase = await createClient();
    const { data } = await supabase.from("newsletter_subscribers").select("id, email, is_active, subscribed_at").order("subscribed_at", { ascending: false }).limit(1000);
    const subs = (data ?? []) as Sub[];
    const active = subs.filter((s) => s.is_active).length;

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div><h1 className="text-2xl font-bold sm:text-3xl">নিউজলেটার</h1><p className="text-sm text-[#766039]">সক্রিয় সাবস্ক্রাইবার: {active} / মোট: {subs.length}</p></div>
                <a href="/admin/newsletter/export" className="rounded-xl bg-linear-to-r from-[#c2972b] to-[#e6c66f] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_3px_12px_rgba(180,135,35,0.18)] transition-all hover:shadow-[0_0_18px_rgba(215,172,59,0.35)] active:scale-95">CSV ডাউনলোড</a>
            </div>
            {saved && <p role="status" className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">আপডেট হয়েছে।</p>}

            {subs.length === 0 ? (
                <div className="rounded-2xl border border-[#d7ac3b]/25 bg-white/60 p-10 text-center text-sm text-[#766039]">এখনও কোনো সাবস্ক্রাইবার নেই।</div>
            ) : (
                <div className="overflow-x-auto rounded-2xl border border-[#d7ac3b]/25 bg-white/60">
                    <table className="w-full min-w-130 text-left text-sm">
                        <thead className="border-b border-[#d7ac3b]/20 text-xs text-[#766039]"><tr><th className="px-4 py-3">ইমেইল</th><th className="px-4 py-3">তারিখ</th><th className="px-4 py-3">অবস্থা</th><th className="px-4 py-3">কাজ</th></tr></thead>
                        <tbody className="divide-y divide-[#d7ac3b]/15">
                            {subs.map((s) => (
                                <tr key={s.id}>
                                    <td className="px-4 py-3 break-all">{s.email}</td>
                                    <td className="px-4 py-3 text-xs">{new Date(s.subscribed_at).toLocaleDateString("bn-BD")}</td>
                                    <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${s.is_active ? "bg-green-100 text-green-800" : "bg-gray-200 text-gray-700"}`}>{s.is_active ? "সক্রিয়" : "আনসাবস্ক্রাইবড"}</span></td>
                                    <td className="px-4 py-3">
                                        <form action={setSubscriberActive}>
                                            <input type="hidden" name="id" value={s.id} />
                                            <input type="hidden" name="active" value={s.is_active ? "0" : "1"} />
                                            <button type="submit" className="rounded-lg border border-[#d7ac3b]/30 bg-white/70 px-2.5 py-1 text-xs font-semibold text-[#766039] transition hover:border-[#d7ac3b]/70 hover:text-[#c2972b] active:scale-95">{s.is_active ? "আনসাবস্ক্রাইব" : "আবার চালু"}</button>
                                        </form>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}

// Private per-request page.
export const instant = false;
