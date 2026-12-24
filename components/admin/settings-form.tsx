"use client";

import { useActionState } from "react";
import { saveSettings, type SettingsFormState } from "@/lib/admin/settings-actions";
import type { PublicSettings } from "@/lib/settings/queries";

const field =
    "w-full rounded-xl border border-[#d7ac3b]/30 bg-white/70 px-3 py-2 text-sm text-[#493b25] outline-none transition focus:border-[#d7ac3b] focus:ring-2 focus:ring-[#d7ac3b]/20";
const label = "mb-1.5 block text-sm font-semibold text-[#493b25]";
const card = "rounded-2xl border border-[#d7ac3b]/25 bg-white/60 p-5";

function Pair({ title, bn, en, bnName, enName, rows = 3 }: { title: string; bn: string; en: string; bnName: string; enName: string; rows?: number }) {
    return (
        <div className="grid gap-3 sm:grid-cols-2">
            <label><span className={label}>{title} (বাংলা)</span><textarea name={bnName} defaultValue={bn} rows={rows} className={field} /></label>
            <label><span className={label}>{title} (English)</span><textarea name={enName} defaultValue={en} rows={rows} className={field} /></label>
        </div>
    );
}

export default function SettingsForm({ settings }: { settings: PublicSettings }) {
    const [state, action, pending] = useActionState<SettingsFormState, FormData>(saveSettings, {});
    const p = settings.pages;

    return (
        <form action={action} className="space-y-6">
            {state.error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{state.error}</p>}

            <section className={card}>
                <h2 className="mb-4 font-bold">সাধারণ তথ্য</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                    <label><span className={label}>ওয়েবসাইটের নাম</span><input name="siteName" defaultValue={settings.siteName} maxLength={80} className={field} /></label>
                    <label><span className={label}>যোগাযোগের ইমেইল</span><input name="contactEmail" type="email" defaultValue={settings.contactEmail} className={field} /></label>
                    <label><span className={label}>যোগাযোগের ফোন</span><input name="contactPhone" defaultValue={settings.contactPhone} maxLength={30} className={field} /></label>
                </div>
                <div className="mt-4"><Pair title="ব্যবসার ঠিকানা" bn={settings.address.bn} en={settings.address.en} bnName="addressBn" enName="addressEn" rows={2} /></div>
            </section>

            <section className={card}>
                <h2 className="mb-4 font-bold">লোগো ও ফেভিকন</h2>
                <div className="grid gap-5 sm:grid-cols-2">
                    {([["logo", "লোগো", settings.logoUrl], ["favicon", "ফেভিকন", settings.faviconUrl]] as const).map(([name, title, current]) => (
                        <div key={name}>
                            <span className={label}>{title}</span>
                            {current && (
                                <div className="mb-2 flex items-center gap-3">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={current} alt="" className="h-12 w-12 rounded-lg border border-[#d7ac3b]/25 bg-white object-contain p-1" />
                                    <label className="flex items-center gap-2 text-sm"><input type="checkbox" name={`remove_${name}`} className="h-4 w-4 accent-[#c2972b]" /> সরান</label>
                                </div>
                            )}
                            <input type="file" name={name} accept="image/jpeg,image/png,image/webp,image/x-icon,image/vnd.microsoft.icon" className="text-sm" />
                        </div>
                    ))}
                </div>
                <p className="mt-3 text-xs text-[#766039]">সর্বোচ্চ ২ MB। ফাঁকা রাখলে বর্তমানটাই থাকবে (কিছু না দিলে ডিফল্ট লোগো)।</p>
            </section>

            <section className={card}>
                <h2 className="mb-4 font-bold">সামাজিক মাধ্যম</h2>
                <div className="grid gap-4 sm:grid-cols-3">
                    <label><span className={label}>Facebook</span><input name="facebook" defaultValue={settings.social.facebook} placeholder="https://..." className={field} /></label>
                    <label><span className={label}>Instagram</span><input name="instagram" defaultValue={settings.social.instagram} placeholder="https://..." className={field} /></label>
                    <label><span className={label}>YouTube</span><input name="youtube" defaultValue={settings.social.youtube} placeholder="https://..." className={field} /></label>
                    <label><span className={label}>TikTok</span><input name="tiktok" defaultValue={settings.social.tiktok} placeholder="https://..." className={field} /></label>
                </div>
            </section>

            <section className={card}>
                <h2 className="mb-4 font-bold">ফুটার ও ঘোষণা বার</h2>
                <Pair title="ফুটারের সংক্ষিপ্ত পরিচিতি" bn={settings.footerAbout.bn} en={settings.footerAbout.en} bnName="footerBn" enName="footerEn" rows={2} />
                <label className="mt-5 flex items-center gap-2 text-sm"><input type="checkbox" name="announcementEnabled" defaultChecked={settings.announcement.enabled} className="h-4 w-4 accent-[#c2972b]" /> সবার ওপরে ঘোষণা বার দেখান</label>
                <div className="mt-3"><Pair title="ঘোষণা" bn={settings.announcement.text.bn} en={settings.announcement.text.en} bnName="announcementBn" enName="announcementEn" rows={2} /></div>
            </section>

            <section className={card}>
                <h2 className="mb-1 font-bold">পেজের লেখা</h2>
                <p className="mb-4 text-xs text-[#766039]">এখানে যা লিখবেন সেটাই ওয়েবসাইটের আমাদের সম্পর্কে, যোগাযোগ, সাধারণ প্রশ্ন, প্রাইভেসি, শর্তাবলী ও রিটার্ন পলিসি পেজে দেখাবে। আইনি লেখা আপনার নিজের বা আইনজীবীর যাচাই করা হওয়া উচিত।</p>
                <div className="space-y-4">
                    <Pair title="আমাদের সম্পর্কে" bn={p.about.bn} en={p.about.en} bnName="aboutBn" enName="aboutEn" rows={5} />
                    <Pair title="যোগাযোগ পেজের অতিরিক্ত লেখা" bn={p.contact.bn} en={p.contact.en} bnName="contactPageBn" enName="contactPageEn" rows={3} />
                    <Pair title="সাধারণ প্রশ্ন (FAQ)" bn={p.faq.bn} en={p.faq.en} bnName="faqBn" enName="faqEn" rows={6} />
                    <Pair title="প্রাইভেসি পলিসি" bn={p.privacy.bn} en={p.privacy.en} bnName="privacyBn" enName="privacyEn" rows={6} />
                    <Pair title="শর্তাবলী" bn={p.terms.bn} en={p.terms.en} bnName="termsBn" enName="termsEn" rows={6} />
                    <Pair title="রিটার্ন পলিসি" bn={p.returns.bn} en={p.returns.en} bnName="returnsBn" enName="returnsEn" rows={6} />
                    <Pair title="শিপিং পলিসি" bn={p.shipping.bn} en={p.shipping.en} bnName="shippingBn" enName="shippingEn" rows={6} />
                </div>
            </section>

            <section className="rounded-2xl border border-amber-300 bg-amber-50 p-5">
                <h2 className="mb-2 font-bold">মেইনটেন্যান্স মোড</h2>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="maintenance" defaultChecked={settings.maintenance} className="h-4 w-4 accent-[#c2972b]" /> চালু করুন (ভিজিটররা দোকানের বদলে &quot;শীঘ্রই ফিরছি&quot; পেজ দেখবে)</label>
                <p className="mt-2 text-xs text-amber-900">আপনি অ্যাডমিন হিসেবে সাইন ইন থাকলে সাইট স্বাভাবিক দেখবেন, আর <code>/login</code> সবসময় খোলা থাকে।</p>
            </section>

            <button type="submit" disabled={pending} className="rounded-xl bg-linear-to-r from-[#c2972b] to-[#e6c66f] px-8 py-3 text-sm font-semibold text-white shadow-[0_3px_12px_rgba(180,135,35,0.18)] transition-all hover:shadow-[0_0_18px_rgba(215,172,59,0.35)] active:scale-95 disabled:cursor-wait disabled:opacity-60">
                {pending ? "সেভ হচ্ছে..." : "সেভ করুন"}
            </button>
        </form>
    );
}
