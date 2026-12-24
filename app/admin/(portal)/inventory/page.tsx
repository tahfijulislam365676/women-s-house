import { requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { adjustStockBySku } from "@/lib/admin/misc-actions";
import type { RawSearchParams } from "@/lib/catalog/params";

type Variant = {
    id: string;
    sku: string;
    options: Record<string, string> | null;
    stock_quantity: number;
    low_stock_threshold: number;
    products: { product_translations: { locale: string; name: string }[] } | null;
};
type Tx = { id: string; change_quantity: number; quantity_after: number; reason: string; note: string | null; created_at: string; product_variants: { sku: string } | null };

const REASON: Record<string, string> = {
    initial: "শুরুর স্টক", purchase: "নতুন মাল কেনা", sale: "বিক্রি", cancel_restock: "বাতিল (স্টক ফেরত)", return_restock: "রিটার্ন (স্টক ফেরত)",
    manual_adjustment: "হাতে সমন্বয়", damage: "নষ্ট/হারানো", correction: "ভুল সংশোধন",
};
const ERRORS: Record<string, string> = { invalid: "তথ্য ঠিক নেই (পরিমাণ ০ হতে পারবে না)।", sku: "এই SKU-র ভ্যারিয়েন্ট পাওয়া যায়নি।", negative: "স্টক শূন্যের নিচে নামানো যাবে না।", failed: "সেভ করা যায়নি।" };

const field = "w-full rounded-xl border border-[#d7ac3b]/30 bg-white/70 px-3 py-2 text-sm text-[#493b25] outline-none transition focus:border-[#d7ac3b] focus:ring-2 focus:ring-[#d7ac3b]/20";

export default async function AdminInventory({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
    await requirePermission("inventory.view");
    const sp = await searchParams;
    const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
    const error = ERRORS[one(sp.error) ?? ""];

    const supabase = await createClient();
    const [{ data: lowRows }, { data: txRows }] = await Promise.all([
        supabase.from("product_variants").select("id, sku, options, stock_quantity, low_stock_threshold, products(product_translations(locale, name))").eq("is_active", true).lte("stock_quantity", 30).order("stock_quantity").limit(500),
        supabase.from("inventory_transactions").select("id, change_quantity, quantity_after, reason, note, created_at, product_variants(sku)").order("created_at", { ascending: false }).limit(50),
    ]);
    const low = ((lowRows ?? []) as unknown as Variant[]).filter((v) => v.stock_quantity <= v.low_stock_threshold);
    const txs = (txRows ?? []) as unknown as Tx[];

    return (
        <div className="space-y-8">
            <h1 className="text-2xl font-bold sm:text-3xl">ইনভেন্টরি</h1>
            {one(sp.saved) === "1" && <p role="status" className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">স্টক আপডেট হয়েছে।</p>}
            {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}

            <section className="rounded-2xl border border-[#d7ac3b]/25 bg-white/60 p-5">
                <h2 className="mb-3 font-bold">স্টক যোগ বা বিয়োগ</h2>
                <form action={adjustStockBySku} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    <label><span className="mb-1 block text-xs text-[#766039]">ভ্যারিয়েন্টের SKU *</span><input name="sku" required className={field} /></label>
                    <label><span className="mb-1 block text-xs text-[#766039]">পরিবর্তন (+৫ বা -২) *</span><input name="change" type="number" step={1} required className={field} /></label>
                    <label>
                        <span className="mb-1 block text-xs text-[#766039]">কারণ</span>
                        <select name="reason" defaultValue="purchase" className={field}>
                            <option value="purchase">নতুন মাল কেনা</option><option value="manual_adjustment">হাতে সমন্বয়</option><option value="damage">নষ্ট/হারানো</option><option value="correction">ভুল সংশোধন</option>
                        </select>
                    </label>
                    <label><span className="mb-1 block text-xs text-[#766039]">নোট</span><input name="note" maxLength={200} className={field} /></label>
                    <div className="flex items-end"><button type="submit" className="rounded-xl bg-linear-to-r from-[#c2972b] to-[#e6c66f] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_3px_12px_rgba(180,135,35,0.18)] transition-all hover:shadow-[0_0_18px_rgba(215,172,59,0.35)] active:scale-95">সেভ করুন</button></div>
                </form>
            </section>

            <section className="rounded-2xl border border-[#d7ac3b]/25 bg-white/60 p-5">
                <h2 className="mb-3 font-bold">কম স্টক ({low.length})</h2>
                {low.length === 0 ? <p className="text-sm text-[#766039]">কম স্টকের কোনো পণ্য নেই।</p> : (
                    <ul className="divide-y divide-[#d7ac3b]/15 text-sm">
                        {low.map((v) => (
                            <li key={v.id} className="flex items-center justify-between gap-3 py-2.5">
                                <div className="min-w-0"><p className="truncate font-semibold">{v.products?.product_translations.find((t) => t.locale === "bn")?.name || v.products?.product_translations[0]?.name || v.sku}</p><p className="text-xs text-[#766039]">{v.sku}{v.options && Object.keys(v.options).length > 0 && ` · ${Object.values(v.options).join(" · ")}`}</p></div>
                                <span className={`rounded-full px-3 py-1 text-xs font-bold ${v.stock_quantity === 0 ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"}`}>{v.stock_quantity === 0 ? "স্টক শেষ" : `${v.stock_quantity}টি`}</span>
                            </li>
                        ))}
                    </ul>
                )}
            </section>

            <section className="rounded-2xl border border-[#d7ac3b]/25 bg-white/60 p-5">
                <h2 className="mb-3 font-bold">সাম্প্রতিক স্টক ইতিহাস</h2>
                {txs.length === 0 ? <p className="text-sm text-[#766039]">এখনও কোনো ইতিহাস নেই।</p> : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-130 text-left text-sm">
                            <thead className="border-b border-[#d7ac3b]/20 text-xs text-[#766039]"><tr><th className="py-2">সময়</th><th>SKU</th><th>পরিবর্তন</th><th>এখন</th><th>কারণ</th></tr></thead>
                            <tbody className="divide-y divide-[#d7ac3b]/15">
                                {txs.map((t) => (
                                    <tr key={t.id}>
                                        <td className="py-2 text-xs">{new Date(t.created_at).toLocaleString("bn-BD")}</td>
                                        <td className="text-xs">{t.product_variants?.sku}</td>
                                        <td className={`font-semibold ${t.change_quantity < 0 ? "text-red-700" : "text-green-700"}`}>{t.change_quantity > 0 ? `+${t.change_quantity}` : t.change_quantity}</td>
                                        <td>{t.quantity_after}</td>
                                        <td className="text-xs">{REASON[t.reason] ?? t.reason}{t.note && ` (${t.note})`}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </div>
    );
}

// Private per-request page.
export const instant = false;
