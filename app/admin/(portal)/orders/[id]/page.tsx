import AdminNotes from "@/components/admin/admin-notes";
import { can, requirePermission } from "@/lib/auth/session";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/format";
import { DeliveryForm, StatusForm } from "@/components/admin/order-forms";
import { markPaymentPaid } from "@/lib/admin/order-actions";
import { PAYMENT_STATUS_LABEL, STATUS_LABEL } from "@/lib/admin/labels";
import type { RawSearchParams } from "@/lib/catalog/params";

type Order = {
    id: string;
    order_number: string;
    customer_name: string;
    phone: string;
    email: string | null;
    district: string;
    area: string | null;
    address_line: string;
    delivery_note: string | null;
    status: string;
    payment_method: string;
    payment_status: string;
    subtotal: number;
    item_discount_total: number;
    coupon_code: string | null;
    coupon_discount: number;
    delivery_charge: number;
    grand_total: number;
    courier_name: string | null;
    tracking_id: string | null;
    delivery_notes: string | null;
    placed_at: string;
    order_items: {
        id: string;
        product_name_bn: string | null;
        product_name_en: string | null;
        sku: string;
        variant_options: Record<string, string>;
        final_unit_price: number;
        quantity: number;
        line_total: number;
    }[];
    order_status_history: { id: string; from_status: string | null; to_status: string; note: string | null; created_at: string }[];
};

const card = "rounded-2xl border border-[#d7ac3b]/25 bg-white/60 p-5";

async function PaymentInfo({ orderId }: { orderId: string }) {
    const supabase = await createClient();
    const { data } = await supabase.from("payments").select("provider, transaction_id, provider_reference").eq("order_id", orderId).limit(1).maybeSingle();
    if (!data?.transaction_id) return null;
    return (
        <p className="mt-2 text-sm">
            {data.provider} · TrxID: <strong>{data.transaction_id}</strong> · পাঠিয়েছেন: {data.provider_reference}
        </p>
    );
}

export default async function AdminOrderDetail({
    params,
    searchParams,
}: {
    params: Promise<{ id: string }>;
    searchParams: Promise<RawSearchParams>;
}) {
    const me = await requirePermission("orders.view");
    const mayUpdate = can(me, "orders.update");
    const { id } = await params;
    const sp = await searchParams;
    if (!z.string().uuid().safeParse(id).success) notFound();

    const supabase = await createClient();
    const { data } = await supabase
        .from("orders")
        .select("*, order_items(*), order_status_history(*)")
        .eq("id", id)
        .maybeSingle();
    if (!data) notFound();

    const o = data as unknown as Order;
    const updated = (Array.isArray(sp.updated) ? sp.updated[0] : sp.updated) === "1";
    const history = [...o.order_status_history].sort((a, b) => a.created_at.localeCompare(b.created_at));

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <Link href="/admin/orders" className="text-xs text-[#766039] hover:text-[#c2972b]">← সব অর্ডার</Link>
                    <h1 className="text-2xl font-bold sm:text-3xl">{o.order_number}</h1>
                    <p className="text-sm text-[#766039]">{new Date(o.placed_at).toLocaleString("bn-BD")}</p>
                </div>
                <Link href={`/admin/orders/${o.id}/invoice`} className="rounded-xl border border-[#d7ac3b]/40 bg-white/60 px-5 py-2.5 text-sm font-semibold text-[#766039] transition hover:border-[#d7ac3b]/70 hover:text-[#c2972b]">
                    ইনভয়েস
                </Link>
            </div>

            {updated && <p role="status" className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">আপডেট হয়েছে।</p>}

            <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
                <div className="space-y-6">
                    <section className={card}>
                        <h2 className="mb-3 font-bold">পণ্য</h2>
                        <ul className="divide-y divide-[#d7ac3b]/15 text-sm">
                            {o.order_items.map((i) => (
                                <li key={i.id} className="flex justify-between gap-3 py-2.5">
                                    <div className="min-w-0">
                                        <p className="font-semibold">{i.product_name_bn || i.product_name_en} × {i.quantity}</p>
                                        <p className="text-xs text-[#766039]">{i.sku}{Object.keys(i.variant_options ?? {}).length > 0 && ` · ${Object.values(i.variant_options).join(" · ")}`}</p>
                                    </div>
                                    <p className="shrink-0 font-semibold">{formatPrice(Number(i.line_total))}</p>
                                </li>
                            ))}
                        </ul>
                        <dl className="mt-4 space-y-1.5 border-t border-[#d7ac3b]/25 pt-3 text-sm text-[#766039]">
                            <div className="flex justify-between"><dt>সাবটোটাল</dt><dd>{formatPrice(Number(o.subtotal))}</dd></div>
                            {Number(o.item_discount_total) > 0 && <div className="flex justify-between"><dt>পণ্যের ছাড়</dt><dd>-{formatPrice(Number(o.item_discount_total))}</dd></div>}
                            {Number(o.coupon_discount) > 0 && <div className="flex justify-between"><dt>কুপন ({o.coupon_code})</dt><dd>-{formatPrice(Number(o.coupon_discount))}</dd></div>}
                            <div className="flex justify-between"><dt>ডেলিভারি</dt><dd>{formatPrice(Number(o.delivery_charge))}</dd></div>
                            <div className="flex justify-between border-t border-[#d7ac3b]/25 pt-2 text-base font-bold text-[#493b25]"><dt>সর্বমোট</dt><dd>{formatPrice(Number(o.grand_total))}</dd></div>
                        </dl>
                    </section>

                    <section className={card}>
                        <h2 className="mb-3 font-bold">কাস্টমার ও ঠিকানা</h2>
                        <p className="text-sm font-semibold">{o.customer_name}</p>
                        <p className="text-sm text-[#766039]">{o.phone}{o.email && ` · ${o.email}`}</p>
                        <p className="mt-2 text-sm text-[#766039]">{o.address_line}{o.area && `, ${o.area}`}, {o.district}</p>
                        {o.delivery_note && <p className="mt-2 rounded-lg bg-[#f5e9cc]/60 px-3 py-2 text-sm text-[#766039]">নির্দেশনা: {o.delivery_note}</p>}
                    </section>

                    <section className={card}>
                        <h2 className="mb-3 font-bold">অবস্থার ইতিহাস</h2>
                        <ul className="space-y-2 text-sm">
                            {history.map((h) => (
                                <li key={h.id} className="flex flex-wrap justify-between gap-2">
                                    <span>{h.from_status ? `${STATUS_LABEL[h.from_status] ?? h.from_status} → ` : ""}<strong>{STATUS_LABEL[h.to_status] ?? h.to_status}</strong>{h.note && <span className="text-[#766039]"> ({h.note})</span>}</span>
                                    <span className="text-xs text-[#766039]">{new Date(h.created_at).toLocaleString("bn-BD")}</span>
                                </li>
                            ))}
                        </ul>
                    </section>
                </div>

                <div className="space-y-6">
                    <section className={card}>
                        <h2 className="mb-3 font-bold">অবস্থা: {STATUS_LABEL[o.status] ?? o.status}</h2>
                        {mayUpdate && <StatusForm id={o.id} current={o.status} />}
                    </section>

                    <section className={card}>
                        <h2 className="mb-1 font-bold">পেমেন্ট</h2>
                        <p className="text-sm text-[#766039]">{o.payment_method.toUpperCase()} · {PAYMENT_STATUS_LABEL[o.payment_status] ?? o.payment_status}</p>
                        {o.payment_method !== "cod" && <PaymentInfo orderId={o.id} />}
                        {mayUpdate && o.payment_status === "pending" && o.payment_method !== "cod" && o.status !== "cancelled" && (
                            <form action={markPaymentPaid} className="mt-3">
                                <input type="hidden" name="id" value={o.id} />
                                <button type="submit" className="rounded-lg border border-[#d7ac3b]/30 bg-white/70 px-3 py-1.5 text-xs font-semibold text-[#766039] transition hover:border-[#d7ac3b]/70 hover:text-[#c2972b]">পেমেন্ট পাওয়া গেছে</button>
                            </form>
                        )}
                        {o.payment_method === "cod" && <p className="mt-2 text-xs text-[#766039]">ক্যাশ অন ডেলিভারি: ডেলিভারড করলে নিজে থেকে &quot;পরিশোধিত&quot; হবে।</p>}
                    </section>

                    <section className={card}>
                        <h2 className="mb-3 font-bold">ডেলিভারি তথ্য</h2>
                        {mayUpdate ? (<DeliveryForm id={o.id} courier={o.courier_name ?? ""} tracking={o.tracking_id ?? ""} notes={o.delivery_notes ?? ""} />) : (<p className="text-sm text-[#766039]">{o.courier_name ?? "—"} {o.tracking_id ?? ""}</p>)}
                    </section>
                    <AdminNotes type="order" id={o.id} />
                </div>
            </div>
        </div>
    );
}

// Private per-request page.
export const instant = false;
