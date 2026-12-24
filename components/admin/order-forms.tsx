"use client";

import { useActionState } from "react";
import {
    updateDelivery,
    updateOrderStatus,
    type OrderFormState,
} from "@/lib/admin/order-actions";
import { STATUS_LABEL } from "@/lib/admin/labels";

const field =
    "w-full rounded-xl border border-[#d7ac3b]/30 bg-white/70 px-3 py-2 text-sm text-[#493b25] outline-none transition focus:border-[#d7ac3b] focus:ring-2 focus:ring-[#d7ac3b]/20";
const button =
    "rounded-xl bg-linear-to-r from-[#c2972b] to-[#e6c66f] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_3px_12px_rgba(180,135,35,0.18)] transition-all hover:shadow-[0_0_18px_rgba(215,172,59,0.35)] active:scale-95 disabled:cursor-wait disabled:opacity-60";

export function StatusForm({ id, current }: { id: string; current: string }) {
    const [state, action, pending] = useActionState<OrderFormState, FormData>(updateOrderStatus, {});
    return (
        <form action={action} className="space-y-3">
            <input type="hidden" name="id" value={id} />
            <select name="status" defaultValue={current} className={field}>
                {Object.entries(STATUS_LABEL).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                ))}
            </select>
            <input name="note" maxLength={300} placeholder="নোট (ঐচ্ছিক)" className={field} />
            {state.error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{state.error}</p>}
            <button type="submit" disabled={pending} className={button}>{pending ? "হচ্ছে..." : "অবস্থা বদলান"}</button>
            <p className="text-xs text-[#766039]">বাতিল বা রিটার্ন করলে স্টক নিজে থেকে ফিরে আসবে। বাতিল ও রিফান্ড করা অর্ডার আর বদলানো যায় না।</p>
        </form>
    );
}

export function DeliveryForm({
    id,
    courier,
    tracking,
    notes,
}: {
    id: string;
    courier: string;
    tracking: string;
    notes: string;
}) {
    const [state, action, pending] = useActionState<OrderFormState, FormData>(updateDelivery, {});
    return (
        <form action={action} className="space-y-3">
            <input type="hidden" name="id" value={id} />
            <input name="courier" list="couriers" defaultValue={courier} maxLength={80} placeholder="কুরিয়ার বাছাই বা লিখুন" className={field} />
            <datalist id="couriers">
                {["Steadfast", "Pathao", "RedX", "Sundarban", "SA Paribahan", "নিজস্ব ডেলিভারি"].map((name) => <option key={name} value={name} />)}
            </datalist>
            <input name="tracking" defaultValue={tracking} maxLength={300} placeholder="ট্র্যাকিং কোড বা কুরিয়ারের ট্র্যাকিং লিংক" className={field} />
            <textarea name="notes" defaultValue={notes} maxLength={500} rows={3} placeholder="ডেলিভারি নোট" className={field} />
            {state.error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{state.error}</p>}
            {state.ok && <p role="status" className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800">সেভ হয়েছে।</p>}
            <button type="submit" disabled={pending} className={button}>{pending ? "সেভ হচ্ছে..." : "সেভ করুন"}</button>
        </form>
    );
}
