import { requirePermission } from "@/lib/auth/session";
import { notFound } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/format";
import PrintButton from "@/components/admin/print-button";

type Order = {
    order_number: string;
    customer_name: string;
    phone: string;
    district: string;
    area: string | null;
    address_line: string;
    payment_method: string;
    subtotal: number;
    item_discount_total: number;
    coupon_code: string | null;
    coupon_discount: number;
    delivery_charge: number;
    grand_total: number;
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
};

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
    await requirePermission("orders.view");
    const { id } = await params;
    if (!z.string().uuid().safeParse(id).success) notFound();

    const supabase = await createClient();
    const { data } = await supabase.from("orders").select("*, order_items(*)").eq("id", id).maybeSingle();
    if (!data) notFound();
    const o = data as unknown as Order;

    return (
        <div className="mx-auto max-w-3xl rounded-2xl border border-[#d7ac3b]/25 bg-white p-8 text-sm print:border-0 print:p-0">
            <div className="mb-6 flex items-start justify-between">
                <div>
                    <h1 className="text-2xl font-bold">Women&apos;s House</h1>
                    <p className="text-[#766039]">ইনভয়েস / Invoice</p>
                </div>
                <div className="text-right">
                    <p className="font-bold">{o.order_number}</p>
                    <p className="text-[#766039]">{new Date(o.placed_at).toLocaleDateString("bn-BD")}</p>
                </div>
            </div>

            <div className="mb-6">
                <p className="font-semibold">{o.customer_name}</p>
                <p>{o.phone}</p>
                <p>{o.address_line}{o.area && `, ${o.area}`}, {o.district}</p>
            </div>

            <table className="w-full text-left">
                <thead className="border-b border-black/20 text-xs">
                    <tr><th className="py-2">পণ্য</th><th>দাম</th><th>পরিমাণ</th><th className="text-right">মোট</th></tr>
                </thead>
                <tbody className="divide-y divide-black/10">
                    {o.order_items.map((i) => (
                        <tr key={i.id}>
                            <td className="py-2">
                                {i.product_name_bn || i.product_name_en}
                                <span className="block text-xs text-[#766039]">{i.sku}{Object.keys(i.variant_options ?? {}).length > 0 && ` · ${Object.values(i.variant_options).join(" · ")}`}</span>
                            </td>
                            <td>{formatPrice(Number(i.final_unit_price))}</td>
                            <td>{i.quantity}</td>
                            <td className="text-right">{formatPrice(Number(i.line_total))}</td>
                        </tr>
                    ))}
                </tbody>
            </table>

            <dl className="ml-auto mt-6 w-64 space-y-1">
                <div className="flex justify-between"><dt>সাবটোটাল</dt><dd>{formatPrice(Number(o.subtotal))}</dd></div>
                {Number(o.item_discount_total) > 0 && <div className="flex justify-between"><dt>ছাড়</dt><dd>-{formatPrice(Number(o.item_discount_total))}</dd></div>}
                {Number(o.coupon_discount) > 0 && <div className="flex justify-between"><dt>কুপন</dt><dd>-{formatPrice(Number(o.coupon_discount))}</dd></div>}
                <div className="flex justify-between"><dt>ডেলিভারি</dt><dd>{formatPrice(Number(o.delivery_charge))}</dd></div>
                <div className="flex justify-between border-t border-black/20 pt-2 text-base font-bold"><dt>সর্বমোট</dt><dd>{formatPrice(Number(o.grand_total))}</dd></div>
            </dl>

            <p className="mt-6 text-xs text-[#766039]">পেমেন্ট: {o.payment_method.toUpperCase()}</p>
            <div className="mt-6"><PrintButton /></div>
        </div>
    );
}

// Private per-request page.
export const instant = false;
