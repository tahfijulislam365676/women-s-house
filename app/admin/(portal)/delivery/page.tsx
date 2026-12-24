import { requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import ConfirmButton from "@/components/admin/confirm-button";
import { deleteZone, saveDeliverySettings, saveZone } from "@/lib/admin/delivery-actions";
import type { RawSearchParams } from "@/lib/catalog/params";

type Zone = {
    id: string;
    name_bn: string;
    name_en: string;
    districts: string[];
    charge: number;
    is_active: boolean;
};

const field =
    "w-full rounded-xl border border-[#d7ac3b]/30 bg-white/70 px-3 py-2 text-sm text-[#493b25] outline-none transition focus:border-[#d7ac3b] focus:ring-2 focus:ring-[#d7ac3b]/20";
const btn =
    "rounded-xl bg-linear-to-r from-[#c2972b] to-[#e6c66f] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_3px_12px_rgba(180,135,35,0.18)] transition-all hover:shadow-[0_0_18px_rgba(215,172,59,0.35)] active:scale-95";

function ZoneForm({ zone }: { zone?: Zone }) {
    return (
        <form action={saveZone} className="grid gap-3 rounded-xl border border-[#d7ac3b]/20 bg-white/50 p-4 sm:grid-cols-2 lg:grid-cols-4">
            {zone && <input type="hidden" name="id" value={zone.id} />}
            <label><span className="mb-1 block text-xs text-[#766039]">নাম (বাংলা) *</span><input name="nameBn" required defaultValue={zone?.name_bn} className={field} /></label>
            <label><span className="mb-1 block text-xs text-[#766039]">Name (English) *</span><input name="nameEn" required defaultValue={zone?.name_en} className={field} /></label>
            <label><span className="mb-1 block text-xs text-[#766039]">চার্জ (৳) *</span><input name="charge" type="number" min={0} step="0.01" required defaultValue={zone ? Number(zone.charge) : undefined} className={field} /></label>
            <label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" name="isActive" defaultChecked={zone?.is_active ?? true} className="h-4 w-4 accent-[#c2972b]" /> সক্রিয়</label>
            <label className="sm:col-span-2 lg:col-span-4">
                <span className="mb-1 block text-xs text-[#766039]">জেলা (ইংরেজি নাম, কমা দিয়ে আলাদা, যেমন: Dhaka, Gazipur, Narayanganj) *</span>
                <textarea name="districts" required rows={2} defaultValue={zone?.districts.filter((d) => /^[\x20-\x7E]+$/.test(d)).join(", ")} className={field} />
            </label>
            <div className="flex gap-2 sm:col-span-2 lg:col-span-4">
                <button type="submit" className={btn}>{zone ? "আপডেট" : "যোগ করুন"}</button>
            </div>
        </form>
    );
}

export default async function AdminDelivery({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
    await requirePermission("delivery.manage");
    const sp = await searchParams;
    const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
    const saved = one(sp.saved) === "1";
    const err = one(sp.error);
    const bad = one(sp.bad);
    const errorText =
        err === "districts" ? `জেলার নাম ঠিক নেই${bad ? `: ${bad}` : ""}। ইংরেজি বানান হুবহু মিলতে হবে (যেমন Cumilla, Chattogram, Cox's Bazar)।`
        : err === "invalid" ? "তথ্য ঠিক নেই। সব ঘর পূরণ করুন।"
        : err ? "সেভ করা যায়নি।" : "";

    const supabase = await createClient();
    const [{ data: zoneRows }, { data: settingRows }] = await Promise.all([
        supabase.from("delivery_zones").select("*").order("charge"),
        supabase.from("site_settings").select("key, value").in("key", ["default_delivery_charge", "min_order_amount"]),
    ]);
    const zones = (zoneRows ?? []) as Zone[];
    const setting = (key: string) => {
        const row = ((settingRows ?? []) as { key: string; value: unknown }[]).find((s) => s.key === key);
        return row ? Number(row.value) : 0;
    };

    return (
        <div className="space-y-8">
            <h1 className="text-2xl font-bold sm:text-3xl">ডেলিভারি</h1>
            {saved && <p role="status" className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">সেভ হয়েছে।</p>}
            {errorText && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{errorText}</p>}

            <section className="rounded-2xl border border-[#d7ac3b]/25 bg-white/60 p-5">
                <h2 className="mb-1 font-bold">সাধারণ চার্জ ও ন্যূনতম অর্ডার</h2>
                <p className="mb-4 text-xs text-[#766039]">নিচের কোনো জোনে জেলা না মিললে এই সাধারণ চার্জ প্রযোজ্য হবে।</p>
                <form action={saveDeliverySettings} className="grid gap-3 sm:grid-cols-3">
                    <label><span className="mb-1 block text-xs text-[#766039]">সাধারণ ডেলিভারি চার্জ (৳)</span><input name="charge" type="number" min={0} step="0.01" required defaultValue={setting("default_delivery_charge")} className={field} /></label>
                    <label><span className="mb-1 block text-xs text-[#766039]">ন্যূনতম অর্ডার (৳, ০ = নেই)</span><input name="minOrder" type="number" min={0} step="0.01" defaultValue={setting("min_order_amount")} className={field} /></label>
                    <div className="flex items-end"><button type="submit" className={btn}>সেভ করুন</button></div>
                </form>
            </section>

            <section className="space-y-4">
                <h2 className="font-bold">ডেলিভারি জোন</h2>
                {zones.map((z) => (
                    <div key={z.id} className="space-y-2">
                        <ZoneForm zone={z} />
                        <form action={deleteZone}>
                            <input type="hidden" name="id" value={z.id} />
                            <ConfirmButton message="এই জোন মুছে ফেলবেন?" className="text-xs font-semibold text-red-700 hover:underline">এই জোন মুছুন</ConfirmButton>
                        </form>
                    </div>
                ))}
                <h3 className="pt-2 text-sm font-bold">নতুন জোন</h3>
                <ZoneForm />
            </section>
        </div>
    );
}

// Private per-request page.
export const instant = false;
