"use client";

import { useActionState } from "react";
import Link from "next/link";
import { saveCoupon, type CouponFormState } from "@/lib/admin/coupon-actions";

export type AdminCouponData = {
    id: string;
    code: string;
    type: "percentage" | "fixed";
    value: string;
    minPurchase: string;
    maxDiscount: string;
    startsAt: string;
    expiresAt: string;
    usageLimit: string;
    perCustomer: string;
    isActive: boolean;
    categoryIds: string[];
    productSkus: string;
};

const field =
    "w-full rounded-xl border border-[#d7ac3b]/30 bg-white/70 px-3 py-2 text-sm text-[#493b25] outline-none transition focus:border-[#d7ac3b] focus:ring-2 focus:ring-[#d7ac3b]/20";
const label = "mb-1.5 block text-sm font-semibold text-[#493b25]";

export default function CouponForm({
    categories,
    coupon,
}: {
    categories: { id: string; name: string; parent: boolean }[];
    coupon?: AdminCouponData;
}) {
    const [state, action, pending] = useActionState<CouponFormState, FormData>(saveCoupon, {});

    return (
        <form action={action} className="space-y-5 rounded-2xl border border-[#d7ac3b]/25 bg-white/60 p-5">
            {coupon && <input type="hidden" name="id" value={coupon.id} />}
            {state.error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{state.error}</p>}

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <label><span className={label}>কুপন কোড *</span><input name="code" required defaultValue={coupon?.code} maxLength={40} style={{ textTransform: "uppercase" }} className={field} /></label>
                <label>
                    <span className={label}>ছাড়ের ধরন</span>
                    <select name="type" defaultValue={coupon?.type ?? "percentage"} className={field}>
                        <option value="percentage">শতাংশ (%)</option>
                        <option value="fixed">নির্দিষ্ট টাকা (৳)</option>
                    </select>
                </label>
                <label><span className={label}>ছাড়ের পরিমাণ *</span><input name="value" type="number" step="0.01" min={0.01} required defaultValue={coupon?.value} className={field} /></label>
                <label><span className={label}>ন্যূনতম কেনাকাটা (৳)</span><input name="minPurchase" type="number" step="0.01" min={0} defaultValue={coupon?.minPurchase ?? "0"} className={field} /></label>
                <label><span className={label}>সর্বোচ্চ ছাড় (৳)</span><input name="maxDiscount" type="number" step="0.01" min={0} defaultValue={coupon?.maxDiscount} className={field} /></label>
                <label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" name="isActive" defaultChecked={coupon?.isActive ?? true} className="h-4 w-4 accent-[#c2972b]" /> সক্রিয়</label>
                <label><span className={label}>শুরু (বাংলাদেশ সময়)</span><input name="startsAt" type="datetime-local" defaultValue={coupon?.startsAt} className={field} /></label>
                <label><span className={label}>শেষ (বাংলাদেশ সময়)</span><input name="expiresAt" type="datetime-local" defaultValue={coupon?.expiresAt} className={field} /></label>
                <div />
                <label><span className={label}>মোট ব্যবহারের সীমা</span><input name="usageLimit" type="number" min={1} step={1} defaultValue={coupon?.usageLimit} className={field} /></label>
                <label><span className={label}>প্রতি কাস্টমারের সীমা</span><input name="perCustomer" type="number" min={1} step={1} defaultValue={coupon?.perCustomer} className={field} /></label>
            </div>
            <p className="text-xs text-[#766039]">সীমা ফাঁকা রাখলে সীমাহীন। &quot;প্রতি কাস্টমার&quot; সীমা দিলে কুপন ব্যবহার করতে লগইন লাগবে।</p>

            <fieldset>
                <legend className={label}>শুধু এই ক্যাটাগরির জন্য (কিছু না বাছলে সব পণ্যে প্রযোজ্য)</legend>
                <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
                    {categories.map((c) => (
                        <label key={c.id} className="flex items-center gap-2">
                            <input type="checkbox" name="categoryIds" value={c.id} defaultChecked={coupon?.categoryIds.includes(c.id)} className="h-4 w-4 accent-[#c2972b]" />
                            <span className={c.parent ? "font-semibold" : "text-[#766039]"}>{c.name}</span>
                        </label>
                    ))}
                </div>
            </fieldset>

            <label className="block">
                <span className={label}>শুধু এই পণ্যের জন্য (SKU, কমা বা নতুন লাইন দিয়ে আলাদা)</span>
                <textarea name="productSkus" rows={3} defaultValue={coupon?.productSkus} className={field} />
            </label>

            <div className="flex gap-3">
                <button type="submit" disabled={pending} className="rounded-xl bg-linear-to-r from-[#c2972b] to-[#e6c66f] px-8 py-3 text-sm font-semibold text-white shadow-[0_3px_12px_rgba(180,135,35,0.18)] transition-all hover:shadow-[0_0_18px_rgba(215,172,59,0.35)] active:scale-95 disabled:cursor-wait disabled:opacity-60">{pending ? "সেভ হচ্ছে..." : "সেভ করুন"}</button>
                <Link href="/admin/coupons" className="rounded-xl border border-[#d7ac3b]/40 bg-white/60 px-6 py-3 text-sm font-semibold text-[#766039] transition hover:border-[#d7ac3b]/70 hover:text-[#c2972b]">বাতিল</Link>
            </div>
        </form>
    );
}
