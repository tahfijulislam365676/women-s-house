import ConfirmButton from "@/components/admin/confirm-button";
import { savePaymentMethod } from "@/lib/admin/payment-actions";
import { requirePermission } from "@/lib/auth/session";
import type { RawSearchParams } from "@/lib/catalog/params";
import { METHOD_TYPES, parseMethods, type ManualMethod } from "@/lib/payments/manual";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

const input = "mt-1 block w-full rounded-xl border border-[#d7ac3b]/30 bg-white/70 px-3 py-2 text-sm";
const button = "rounded-lg border border-[#d7ac3b]/40 bg-white/70 px-4 py-2 text-sm font-semibold";

function MethodForm({ method }: { method?: ManualMethod }) {
    return (
        <form action={savePaymentMethod} className="grid gap-3 rounded-2xl border border-[#d7ac3b]/25 bg-white/60 p-5 text-sm sm:grid-cols-2">
            <input type="hidden" name="id" value={method?.id ?? ""} />
            <label>ধরন
                <select name="type" defaultValue={method?.type ?? "bkash"} className={input}>
                    {Object.entries(METHOD_TYPES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
            </label>
            <label>কাস্টমার যে নাম দেখবে
                <input name="label" required defaultValue={method?.label} placeholder="bKash (Send Money)" className={input} />
            </label>
            <label>নম্বর বা অ্যাকাউন্ট
                <input name="account" required defaultValue={method?.account} className={input} />
            </label>
            <label>ক্রম
                <input name="sort" type="number" min={0} max={99} defaultValue={method?.sort ?? 1} className={input} />
            </label>
            <label className="sm:col-span-2">নির্দেশনা
                <textarea name="instructions" rows={2} maxLength={400} defaultValue={method?.instructions} className={input} />
            </label>
            <label className="flex items-center gap-2"><input type="checkbox" name="active" defaultChecked={method?.active ?? true} /> চালু</label>
            <div className="flex justify-end gap-2">
                {method && <ConfirmButton message="এই পেমেন্ট মেথড মুছবেন?" name="remove" value="1" className={button}>মুছুন</ConfirmButton>}
                <button type="submit" className={button}>{method ? "সেভ করুন" : "যোগ করুন"}</button>
            </div>
        </form>
    );
}

export default async function PaymentsPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
    await requirePermission("settings.manage");
    const sp = await searchParams;
    const supabase = await createClient();
    const { data } = await supabase.from("site_settings").select("value").eq("key", "payment_methods").maybeSingle();

    return (
        <div className="space-y-5">
            <h1 className="text-3xl font-bold">পেমেন্ট মেথড</h1>
            <p className="text-sm text-[#766039]">ক্যাশ অন ডেলিভারি সবসময় থাকে। এখানে নিজের bKash, Nagad, Rocket বা ব্যাংক নম্বর যোগ করুন। কাস্টমার Transaction ID দেবে, আপনি মিলিয়ে অর্ডারে “পেমেন্ট পাওয়া গেছে” চাপবেন।</p>
            {sp.saved && <p role="status" className="text-sm text-green-700">সেভ হয়েছে।</p>}
            {sp.error && <p role="alert" className="text-sm text-red-700">সেভ হয়নি। সব ঘর ঠিকভাবে পূরণ করুন।</p>}
            {parseMethods(data?.value).map((m) => <MethodForm key={m.id} method={m} />)}
            <h2 className="text-xl font-bold">নতুন যোগ করুন</h2>
            <MethodForm />
        </div>
    );
}
