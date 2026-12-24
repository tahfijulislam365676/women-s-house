import { can, requirePermission } from "@/lib/auth/session";
import Link from "next/link";
import Form from "next/form";
import { createClient } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/format";
import { countBy, dhakaDate, revenuePeriods, type OrderStat } from "@/lib/admin/stats";
import type { RawSearchParams } from "@/lib/catalog/params";

const STATUS_LABEL: Record<string, string> = {
    pending: "পেন্ডিং",
    confirmed: "কনফার্মড",
    processing: "প্রসেসিং",
    shipped: "শিপড",
    delivered: "ডেলিভারড",
    cancelled: "বাতিল",
    returned: "রিটার্ন",
    refunded: "রিফান্ড",
};

function Card({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
    return (
        <div className="rounded-2xl border border-[#d7ac3b]/25 bg-linear-to-br from-[#fffdf7] via-[#fffaf0] to-[#f8efd9] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_5px_25px_rgba(180,135,35,0.08)]">
            <p className="text-sm text-[#766039]">{label}</p>
            <p className="mt-2 text-2xl font-bold text-[#a77b20]">{value}</p>
            {hint && <p className="mt-1 text-xs text-[#766039]/70">{hint}</p>}
        </div>
    );
}

const METHOD_LABEL: Record<string, string> = { cod: "ক্যাশ অন ডেলিভারি", bkash: "bKash", nagad: "Nagad", online_gateway: "কার্ড/অনলাইন" };
const PAY_LABEL: Record<string, string> = { pending: "বাকি", paid: "পরিশোধিত", failed: "ব্যর্থ", cancelled: "বাতিল", refunded: "রিফান্ড" };

function Breakdown({ title, rows }: { title: string; rows: [string, number][] }) {
    return (
        <section className="rounded-2xl border border-[#d7ac3b]/25 bg-white/60 p-5">
            <h2 className="mb-3 font-bold">{title}</h2>
            {rows.length === 0 ? (
                <p className="text-sm text-[#766039]">কোনো তথ্য নেই।</p>
            ) : (
                <ul className="divide-y divide-[#d7ac3b]/15 text-sm">
                    {rows.map(([label, n]) => (
                        <li key={label} className="flex justify-between gap-3 py-2"><span>{label}</span><span className="font-semibold text-[#a77b20]">{n}</span></li>
                    ))}
                </ul>
            )}
        </section>
    );
}

export default async function AdminDashboard({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
    const me = await requirePermission("dashboard.view");
    const reports = can(me, "reports.view");
    const supabase = await createClient();
    const sp = await searchParams;
    const day = (v: string | string[] | undefined) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "");
    const from = day(sp.from);
    const to = day(sp.to);

    // Supabase returns at most 1000 rows per request, so read in pages.
    const allOrders = async () => {
        const rows: OrderStat[] = [];
        for (let start = 0; ; start += 1000) {
            const { data, error } = await supabase
                .from("orders")
                .select("status, grand_total, placed_at, delivered_at, payment_method, payment_status, courier_name")
                .order("placed_at")
                .order("id")
                .range(start, start + 999);
            if (error) return { data: rows, error };
            rows.push(...((data ?? []) as OrderStat[]));
            if (!data || data.length < 1000) return { data: rows, error: null };
        }
    };

    const [orders, products, customers, variants, recent, best] = await Promise.all([
        allOrders(),
        supabase.from("products").select("id", { count: "exact", head: true }),
        supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "customer"),
        supabase
            .from("product_variants")
            .select("stock_quantity, low_stock_threshold")
            .eq("is_active", true)
            .lte("stock_quantity", 50)
            .limit(5000),
        supabase
            .from("orders")
            .select("id, order_number, customer_name, status, grand_total, placed_at")
            .order("placed_at", { ascending: false })
            .limit(5),
        supabase
            .from("products")
            .select("id, sku, sold_count, product_translations(locale, name)")
            .gt("sold_count", 0)
            .order("sold_count", { ascending: false })
            .limit(5),
    ]);

    const failed = [orders, products, customers, variants, recent, best].find((r) => r.error);
    if (failed?.error) console.error("dashboard query failed:", failed.error.code, failed.error.message);

    const everyOrder = orders.data;
    const revenueBy = revenuePeriods(everyOrder, new Date());
    // The date filter applies to the order cards and breakdowns below.
    const orderRows = everyOrder.filter((o) => {
        const d = dhakaDate(o.placed_at);
        return (!from || d >= from) && (!to || d <= to);
    });
    const count = (status: string) => orderRows.filter((o) => o.status === status).length;
    const revenue = orderRows
        .filter((o) => o.status === "delivered")
        .reduce((sum, o) => sum + Number(o.grand_total), 0);
    const lowStock = ((variants.data ?? []) as { stock_quantity: number; low_stock_threshold: number }[]).filter(
        (v) => v.stock_quantity <= v.low_stock_threshold
    ).length;

    const recentOrders = (recent.data ?? []) as {
        id: string;
        order_number: string;
        customer_name: string;
        status: string;
        grand_total: number;
        placed_at: string;
    }[];
    const bestSellers = (best.data ?? []) as {
        id: string;
        sku: string;
        sold_count: number;
        product_translations: { locale: string; name: string }[];
    }[];

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-2xl font-bold sm:text-3xl">ড্যাশবোর্ড</h1>
            </div>

            {failed && (
                <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                    কিছু তথ্য ডাটাবেস থেকে পড়া যায়নি, তাই নিচের সংখ্যা অসম্পূর্ণ হতে পারে।
                </p>
            )}

            {reports && (<div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <Card label="আজকের আয়" value={formatPrice(revenueBy.today)} />
                <Card label="গত ৭ দিনের আয়" value={formatPrice(revenueBy.week)} />
                <Card label="এই মাসের আয়" value={formatPrice(revenueBy.month)} />
                <Card label="এই বছরের আয়" value={formatPrice(revenueBy.year)} />
            </div>)}

            <Form action="/admin" className="flex flex-wrap items-end gap-3 text-sm">
                <label>শুরুর তারিখ<input type="date" name="from" defaultValue={from} className="mt-1 block rounded-xl border border-[#d7ac3b]/30 bg-white/70 px-3 py-2" /></label>
                <label>শেষ তারিখ<input type="date" name="to" defaultValue={to} className="mt-1 block rounded-xl border border-[#d7ac3b]/30 bg-white/70 px-3 py-2" /></label>
                <button type="submit" className="rounded-xl border border-[#d7ac3b]/40 bg-white/60 px-4 py-2 font-semibold text-[#766039]">ফিল্টার</button>
                <Link href="/admin" className="py-2 font-semibold text-[#b58b2b]">সব দেখুন</Link>
            </Form>

            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {reports && <Card label="মোট আয়" value={formatPrice(revenue)} hint="ডেলিভারি হওয়া অর্ডার থেকে" />}
                <Card label="মোট অর্ডার" value={orderRows.length} />
                <Card label="পেন্ডিং অর্ডার" value={count("pending")} />
                <Card label="প্রসেসিং অর্ডার" value={count("processing")} />
                <Card label="ডেলিভারড অর্ডার" value={count("delivered")} />
                <Card label="বাতিল অর্ডার" value={count("cancelled")} />
                <Card label="রিটার্ন অর্ডার" value={count("returned")} />
                {can(me, "customers.view") && <Card label="মোট কাস্টমার" value={customers.count ?? 0} />}
                <Card label="মোট পণ্য" value={products.count ?? 0} hint={`কম স্টক: ${lowStock}টি ভ্যারিয়েন্ট`} />
            </div>

            <div className={can(me, "orders.view") ? "grid gap-6 lg:grid-cols-2" : "hidden"}>
                {reports && <Breakdown title="পেমেন্ট পরিসংখ্যান" rows={countBy(orderRows, (o) => `${METHOD_LABEL[o.payment_method] ?? o.payment_method} · ${PAY_LABEL[o.payment_status] ?? o.payment_status}`)} />}
                {reports && <Breakdown title="ডেলিভারি পরিসংখ্যান" rows={countBy(orderRows, (o) => `${o.courier_name || "কুরিয়ার দেওয়া হয়নি"} · ${STATUS_LABEL[o.status] ?? o.status}`)} />}
                <section className="rounded-2xl border border-[#d7ac3b]/25 bg-white/60 p-5">
                    <h2 className="mb-4 font-bold">সাম্প্রতিক অর্ডার</h2>
                    {recentOrders.length === 0 ? (
                        <p className="text-sm text-[#766039]">এখনও কোনো অর্ডার নেই।</p>
                    ) : (
                        <ul className="divide-y divide-[#d7ac3b]/15 text-sm">
                            {recentOrders.map((o) => (
                                <li key={o.id} className="flex items-center justify-between gap-3 py-2.5">
                                    <div className="min-w-0">
                                        <p className="font-semibold">{o.order_number}</p>
                                        <p className="truncate text-xs text-[#766039]">{o.customer_name}</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="font-semibold text-[#a77b20]">{formatPrice(Number(o.grand_total))}</p>
                                        <p className="text-xs text-[#766039]">{STATUS_LABEL[o.status] ?? o.status}</p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                <section className="rounded-2xl border border-[#d7ac3b]/25 bg-white/60 p-5">
                    <h2 className="mb-4 font-bold">সবচেয়ে বেশি বিক্রি হওয়া পণ্য</h2>
                    {bestSellers.length === 0 ? (
                        <p className="text-sm text-[#766039]">এখনও কোনো বিক্রি হয়নি।</p>
                    ) : (
                        <ul className="divide-y divide-[#d7ac3b]/15 text-sm">
                            {bestSellers.map((p) => (
                                <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                                    <div className="min-w-0">
                                        <p className="truncate font-semibold">
                                            {p.product_translations.find((t) => t.locale === "bn")?.name ??
                                                p.product_translations[0]?.name ??
                                                p.sku}
                                        </p>
                                        <p className="text-xs text-[#766039]">{p.sku}</p>
                                    </div>
                                    <p className="font-semibold text-[#a77b20]">{p.sold_count}টি</p>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </div>

            {can(me, "products.create") && (<Link
                href="/admin/products/new"
                className="inline-block rounded-xl bg-linear-to-r from-[#c2972b] to-[#e6c66f] px-5 py-3 text-sm font-semibold text-white shadow-[0_3px_12px_rgba(180,135,35,0.18)] transition-all hover:shadow-[0_0_18px_rgba(215,172,59,0.35)] active:scale-95"
            >
                নতুন পণ্য যোগ করুন
            </Link>)}
        </div>
    );
}

// Private per-request page.
export const instant = false;
