import { requirePermission } from "@/lib/auth/session";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/format";
import type { RawSearchParams } from "@/lib/catalog/params";
import { STATUS_LABEL } from "@/lib/admin/labels";

type Row = {
    id: string;
    order_number: string;
    customer_name: string;
    phone: string;
    district: string;
    status: string;
    payment_method: string;
    payment_status: string;
    grand_total: number;
    placed_at: string;
};

export default async function AdminOrders({
    searchParams,
}: {
    searchParams: Promise<RawSearchParams>;
}) {
    await requirePermission("orders.view");
    const sp = await searchParams;
    const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
    const q = (first(sp.q) ?? "").replace(/[,()%*\\"]/g, " ").trim().slice(0, 40);
    const status = Object.keys(STATUS_LABEL).includes(first(sp.status) ?? "") ? (first(sp.status) as string) : "";

    const supabase = await createClient();
    let query = supabase
        .from("orders")
        .select("id, order_number, customer_name, phone, district, status, payment_method, payment_status, grand_total, placed_at")
        .order("placed_at", { ascending: false })
        .limit(200);
    if (status) query = query.eq("status", status);
    if (q) query = query.or(`order_number.ilike."%${q}%",customer_name.ilike."%${q}%",phone.ilike."%${q}%"`);

    const { data, error } = await query;
    const rows = (data ?? []) as Row[];

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold sm:text-3xl">অর্ডার</h1>

            <form method="GET" className="flex flex-wrap gap-3">
                <input
                    name="q"
                    defaultValue={q}
                    placeholder="অর্ডার নম্বর, নাম বা ফোন"
                    className="min-w-60 flex-1 rounded-xl border border-[#d7ac3b]/30 bg-white/70 px-4 py-2 text-sm outline-none focus:border-[#d7ac3b] focus:ring-2 focus:ring-[#d7ac3b]/20"
                />
                <select name="status" defaultValue={status} className="rounded-xl border border-[#d7ac3b]/30 bg-white/70 px-3 py-2 text-sm outline-none focus:border-[#d7ac3b]">
                    <option value="">সব অবস্থা</option>
                    {Object.entries(STATUS_LABEL).map(([value, label]) => (
                        <option key={value} value={value}>{label}</option>
                    ))}
                </select>
                <button type="submit" className="rounded-xl border border-[#d7ac3b]/30 bg-white/70 px-4 py-2 text-sm font-semibold text-[#766039] transition hover:border-[#d7ac3b]/70 hover:text-[#c2972b] active:scale-95">
                    খুঁজুন
                </button>
            </form>

            {error && (
                <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">অর্ডার আনা যায়নি: {error.message}</p>
            )}

            {rows.length === 0 && !error ? (
                <div className="rounded-2xl border border-[#d7ac3b]/25 bg-white/60 p-10 text-center text-sm text-[#766039]">কোনো অর্ডার পাওয়া যায়নি।</div>
            ) : (
                <div className="overflow-x-auto rounded-2xl border border-[#d7ac3b]/25 bg-white/60">
                    <table className="w-full min-w-170 text-left text-sm">
                        <thead className="border-b border-[#d7ac3b]/20 text-xs text-[#766039]">
                            <tr>
                                <th className="px-4 py-3">অর্ডার</th>
                                <th className="px-4 py-3">কাস্টমার</th>
                                <th className="px-4 py-3">মোট</th>
                                <th className="px-4 py-3">পেমেন্ট</th>
                                <th className="px-4 py-3">অবস্থা</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#d7ac3b]/15">
                            {rows.map((o) => (
                                <tr key={o.id}>
                                    <td className="px-4 py-3">
                                        <Link href={`/admin/orders/${o.id}`} className="font-semibold hover:text-[#c2972b]">{o.order_number}</Link>
                                        <p className="text-xs text-[#766039]">{new Date(o.placed_at).toLocaleString("bn-BD")}</p>
                                    </td>
                                    <td className="px-4 py-3">
                                        <p>{o.customer_name}</p>
                                        <p className="text-xs text-[#766039]">{o.phone} · {o.district}</p>
                                    </td>
                                    <td className="px-4 py-3 font-semibold text-[#a77b20]">{formatPrice(Number(o.grand_total))}</td>
                                    <td className="px-4 py-3 text-xs">{o.payment_method.toUpperCase()} · {o.payment_status}</td>
                                    <td className="px-4 py-3">
                                        <span className="rounded-full bg-[#f5e9cc] px-2.5 py-1 text-xs font-semibold text-[#8d6720]">{STATUS_LABEL[o.status] ?? o.status}</span>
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
