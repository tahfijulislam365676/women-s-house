"use client";

import { useActionState } from "react";
import Link from "next/link";
import { saveBanner, type BannerFormState } from "@/lib/admin/homepage-actions";

export type AdminBannerData = {
    id: string;
    placement: "hero" | "promo";
    link: string;
    sortOrder: number;
    isActive: boolean;
    startsAt: string;
    endsAt: string;
    imageUrl: string;
    mobileImageUrl: string | null;
    headingBn: string; headingEn: string;
    descriptionBn: string; descriptionEn: string;
    buttonBn: string; buttonEn: string;
};

const field = "w-full rounded-xl border border-[#d7ac3b]/30 bg-white/70 px-3 py-2 text-sm text-[#493b25] outline-none transition focus:border-[#d7ac3b] focus:ring-2 focus:ring-[#d7ac3b]/20";
const label = "mb-1.5 block text-sm font-semibold text-[#493b25]";

export default function BannerForm({ banner }: { banner?: AdminBannerData }) {
    const [state, action, pending] = useActionState<BannerFormState, FormData>(saveBanner, {});

    return (
        <form action={action} className="space-y-5 rounded-2xl border border-[#d7ac3b]/25 bg-white/60 p-5">
            {banner && <input type="hidden" name="id" value={banner.id} />}
            {state.error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{state.error}</p>}

            <div className="grid gap-4 sm:grid-cols-3">
                <label>
                    <span className={label}>জায়গা</span>
                    <select name="placement" defaultValue={banner?.placement ?? "hero"} className={field}>
                        <option value="hero">হিরো (হোমপেজের মূল স্লাইডার)</option>
                        <option value="promo">প্রমো (পণ্যের মাঝের ছোট ব্যানার)</option>
                    </select>
                </label>
                <label><span className={label}>লিংক (/shop বা https://...)</span><input name="link" defaultValue={banner?.link} className={field} /></label>
                <label><span className={label}>ক্রম (ছোট আগে)</span><input name="sortOrder" type="number" min={0} defaultValue={banner?.sortOrder ?? 0} className={field} /></label>
                <label><span className={label}>শুরু (বাংলাদেশ সময়)</span><input name="startsAt" type="datetime-local" defaultValue={banner?.startsAt} className={field} /></label>
                <label><span className={label}>শেষ (বাংলাদেশ সময়)</span><input name="endsAt" type="datetime-local" defaultValue={banner?.endsAt} className={field} /></label>
                <label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" name="isActive" defaultChecked={banner?.isActive ?? true} className="h-4 w-4 accent-[#c2972b]" /> সক্রিয়</label>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
                <div>
                    <span className={label}>ছবি {banner ? "" : "*"} (ডেস্কটপ, চওড়া ছবি ভালো)</span>
                    {banner && (/* eslint-disable-next-line @next/next/no-img-element */ <img src={banner.imageUrl} alt="" className="mb-2 h-24 w-auto rounded-lg object-cover" />)}
                    <input type="file" name="image" accept="image/jpeg,image/png,image/webp,image/avif" required={!banner} className="text-sm" />
                </div>
                <div>
                    <span className={label}>মোবাইলের ছবি (ঐচ্ছিক, লম্বা ছবি)</span>
                    {banner?.mobileImageUrl && (
                        <div className="mb-2 flex items-center gap-3">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={banner.mobileImageUrl} alt="" className="h-24 w-auto rounded-lg object-cover" />
                            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="removeMobile" className="h-4 w-4 accent-[#c2972b]" /> সরান</label>
                        </div>
                    )}
                    <input type="file" name="mobileImage" accept="image/jpeg,image/png,image/webp,image/avif" className="text-sm" />
                </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
                <label><span className={label}>শিরোনাম (বাংলা)</span><input name="headingBn" defaultValue={banner?.headingBn} maxLength={120} className={field} /></label>
                <label><span className={label}>Heading (English)</span><input name="headingEn" defaultValue={banner?.headingEn} maxLength={120} className={field} /></label>
                <label><span className={label}>বিবরণ (বাংলা)</span><input name="descriptionBn" defaultValue={banner?.descriptionBn} maxLength={300} className={field} /></label>
                <label><span className={label}>Description (English)</span><input name="descriptionEn" defaultValue={banner?.descriptionEn} maxLength={300} className={field} /></label>
                <label><span className={label}>বাটনের লেখা (বাংলা)</span><input name="buttonBn" defaultValue={banner?.buttonBn} maxLength={40} className={field} /></label>
                <label><span className={label}>Button text (English)</span><input name="buttonEn" defaultValue={banner?.buttonEn} maxLength={40} className={field} /></label>
            </div>
            <p className="text-xs text-[#766039]">বাটনের লেখা দিলে ছবির ওপর বাটন আসবে, না দিলে পুরো ছবিটাই লিংক হবে।</p>

            <div className="flex gap-3">
                <button type="submit" disabled={pending} className="rounded-xl bg-linear-to-r from-[#c2972b] to-[#e6c66f] px-8 py-3 text-sm font-semibold text-white shadow-[0_3px_12px_rgba(180,135,35,0.18)] transition-all hover:shadow-[0_0_18px_rgba(215,172,59,0.35)] active:scale-95 disabled:cursor-wait disabled:opacity-60">{pending ? "সেভ হচ্ছে..." : "সেভ করুন"}</button>
                <Link href="/admin/homepage" className="rounded-xl border border-[#d7ac3b]/40 bg-white/60 px-6 py-3 text-sm font-semibold text-[#766039] transition hover:border-[#d7ac3b]/70 hover:text-[#c2972b]">বাতিল</Link>
            </div>
        </form>
    );
}
