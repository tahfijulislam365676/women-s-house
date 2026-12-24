import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/format";
import type { RawSearchParams } from "@/lib/catalog/params";

type Profile = { id: string; full_name: string | null; email: string | null; phone: string | null; is_active: boolean; created_at: string };

export default async function AdminCustomers({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
    await requirePermission("customers.view");
    const sp = await searchParams;
    const q = ((Array.isArray(sp.q) ? sp.q[0] : sp.q) ?? "").replace(/[,()%*\\"]/g, " ").trim().slice(0, 40);

    const supabase = await createClient();
    let query = supabase.from("profiles").select("id, full_name, email, phone, is_active, created_at").eq("role", "customer").order("created_at", { ascending: false }).limit(200);
    if (q) query = query.or(`full_name.ilike."%${q}%",email.ilike."%${q}%",phone.ilike."%${q}%"`);

    const [{ data }, { data: orderRows }] = await Promise.all([
        query,
        supabase.from("orders").select("user_id, grand_total, status").not("user_id", "is", null).limit(5000),
    ]);
    const customers = (data ?? []) as Profile[];
    const stats = new Map<string, { orders: number; spent: number }>();
    for (const o of (orderRows ?? []) as { user_id: string; grand_total: number; status: string }[]) {
        const s = stats.get(o.user_id) ?? { orders: 0, spent: 0 };
        s.orders += 1;
        if (o.status === "delivered") s.spent += Number(o.grand_total);
        stats.set(o.user_id, s);
    }

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold sm:text-3xl">কাস্টমার</h1>
            <form method="GET" className="flex gap-3">
                <input name="q" defaultValue={q} placeholder="নাম, ইমেইল বা ফোন" className="min-w-60 flex-1 rounded-xl border border-[#d7ac3b]/30 bg-white/70 px-4 py-2 text-sm outline-none focus:border-[#d7ac3b] focus:ring-2 focus:ring-[#d7ac3b]/20" />
                <button type="submit" className="rounded-xl border border-[#d7ac3b]/30 bg-white/70 px-4 py-2 text-sm font-semibold text-[#766039] transition hover:border-[#d7ac3b]/70 hover:text-[#c2972b] active:scale-95">খুঁজুন</button>
            </form>

            {customers.length === 0 ? (
                <div className="rounded-2xl border border-[#d7ac3b]/25 bg-white/60 p-10 text-center text-sm text-[#766039]">কোনো কাস্টমার পাওয়া যায়নি।</div>
            ) : (
                <div className="overflow-x-auto rounded-2xl border border-[#d7ac3b]/25 bg-white/60">
                    <table className="w-full min-w-170 text-left text-sm">
                        <thead className="border-b border-[#d7ac3b]/20 text-xs text-[#766039]"><tr><th className="px-4 py-3">নাম</th><th className="px-4 py-3">যোগাযোগ</th><th className="px-4 py-3">অর্ডার</th><th className="px-4 py-3">মোট কেনা</th><th className="px-4 py-3">অবস্থা</th></tr></thead>
                        <tbody className="divide-y divide-[#d7ac3b]/15">
                            {customers.map((c) => (
                                <tr key={c.id}>
                                    <td className="px-4 py-3"><Link href={`/admin/customers/${c.id}`} className="font-semibold hover:text-[#c2972b]">{c.full_name || "(নাম নেই)"}</Link><p className="text-xs text-[#766039]">{new Date(c.created_at).toLocaleDateString("bn-BD")}</p></td>
                                    <td className="px-4 py-3 text-xs">{c.email}<br />{c.phone}</td>
                                    <td className="px-4 py-3">{stats.get(c.id)?.orders ?? 0}</td>
                                    <td className="px-4 py-3 font-semibold text-[#a77b20]">{formatPrice(stats.get(c.id)?.spent ?? 0)}</td>
                                    <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${c.is_active ? "bg-green-100 text-green-800" : "bg-gray-200 text-gray-700"}`}>{c.is_active ? "সক্রিয়" : "বন্ধ"}</span></td>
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
