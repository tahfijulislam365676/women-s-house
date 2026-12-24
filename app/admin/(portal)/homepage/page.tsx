import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getAdminCategories } from "@/lib/admin/queries";
import ConfirmButton from "@/components/admin/confirm-button";
import { deleteBanner, deleteSection, saveSection } from "@/lib/admin/homepage-actions";
import type { RawSearchParams } from "@/lib/catalog/params";

const TYPE_LABEL: Record<string, string> = {
    new_arrivals: "নতুন কালেকশন (\"নতুন\" টিক দেওয়া পণ্য)",
    featured: "ফিচার্ড (\"ফিচার্ড\" টিক দেওয়া পণ্য)",
    best_sellers: "বেস্ট সেলার (বিক্রি অনুযায়ী নিজে থেকে)",
    special_offers: "বিশেষ অফার (ছাড়ের দামের পণ্য)",
    discounted: "ছাড়ের পণ্য",
    category: "একটি ক্যাটাগরির পণ্য",
    custom_products: "হাতে বাছা পণ্য (SKU দিয়ে)",
};
const ERRORS: Record<string, string> = {
    failed: "সেভ করা যায়নি।",
    invalid: "তথ্য ঠিক নেই।",
    title: "কমপক্ষে একটি ভাষায় শিরোনাম দিন।",
    key: "কী (key) শুধু ছোট ইংরেজি অক্ষর, সংখ্যা ও আন্ডারস্কোর দিয়ে হতে হবে (যেমন summer_sale)।",
    category: "ক্যাটাগরি বাছাই করুন।",
    duplicate: "এই কী আগে থেকেই আছে।",
    sku: "কিছু SKU-র পণ্য পাওয়া যায়নি। বাকিগুলো সেভ হয়েছে।",
};

type Section = {
    id: string;
    section_key: string;
    section_type: string;
    category_id: string | null;
    max_items: number;
    sort_order: number;
    is_visible: boolean;
    homepage_section_translations: { locale: string; title: string; subtitle: string | null }[];
    homepage_section_products: { sort_order: number; products: { sku: string } | null }[];
};
type Banner = {
    id: string;
    placement: string;
    image_url: string;
    sort_order: number;
    is_active: boolean;
    banner_translations: { locale: string; heading: string | null }[];
};

const field = "w-full rounded-xl border border-[#d7ac3b]/30 bg-white/70 px-3 py-2 text-sm text-[#493b25] outline-none transition focus:border-[#d7ac3b] focus:ring-2 focus:ring-[#d7ac3b]/20";
const btn = "rounded-xl bg-linear-to-r from-[#c2972b] to-[#e6c66f] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_3px_12px_rgba(180,135,35,0.18)] transition-all hover:shadow-[0_0_18px_rgba(215,172,59,0.35)] active:scale-95";

function SectionForm({ section, categories }: { section?: Section; categories: { id: string; name: string }[] }) {
    const t = (locale: string) => section?.homepage_section_translations.find((x) => x.locale === locale);
    const skus = section?.homepage_section_products.sort((a, b) => a.sort_order - b.sort_order).map((p) => p.products?.sku).filter(Boolean).join(", ");

    return (
        <form action={saveSection} className="grid gap-3 rounded-xl border border-[#d7ac3b]/20 bg-white/50 p-4 sm:grid-cols-2 lg:grid-cols-4">
            {section && <input type="hidden" name="id" value={section.id} />}
            {section ? (
                <div className="sm:col-span-2 lg:col-span-4 text-sm"><strong>{section.section_key}</strong> <span className="text-[#766039]">· {TYPE_LABEL[section.section_type]}</span></div>
            ) : (
                <>
                    <label><span className="mb-1 block text-xs text-[#766039]">কী (ইংরেজি, যেমন summer_sale) *</span><input name="sectionKey" required pattern="[a-z0-9]+(_[a-z0-9]+)*" className={field} /></label>
                    <label className="lg:col-span-2">
                        <span className="mb-1 block text-xs text-[#766039]">ধরন *</span>
                        <select name="type" defaultValue="featured" className={field}>
                            {Object.entries(TYPE_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                        </select>
                    </label>
                    <label>
                        <span className="mb-1 block text-xs text-[#766039]">ক্যাটাগরি (শুধু &quot;ক্যাটাগরি&quot; ধরনের জন্য)</span>
                        <select name="categoryId" defaultValue="" className={field}>
                            <option value="">—</option>
                            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                    </label>
                </>
            )}
            <label><span className="mb-1 block text-xs text-[#766039]">শিরোনাম (বাংলা)</span><input name="titleBn" defaultValue={t("bn")?.title} className={field} /></label>
            <label><span className="mb-1 block text-xs text-[#766039]">Title (English)</span><input name="titleEn" defaultValue={t("en")?.title} className={field} /></label>
            <label><span className="mb-1 block text-xs text-[#766039]">উপশিরোনাম (বাংলা)</span><input name="subtitleBn" defaultValue={t("bn")?.subtitle ?? ""} className={field} /></label>
            <label><span className="mb-1 block text-xs text-[#766039]">Subtitle (English)</span><input name="subtitleEn" defaultValue={t("en")?.subtitle ?? ""} className={field} /></label>
            <label><span className="mb-1 block text-xs text-[#766039]">ক্রম (ছোট আগে)</span><input name="sortOrder" type="number" min={0} defaultValue={section?.sort_order ?? 10} className={field} /></label>
            <label><span className="mb-1 block text-xs text-[#766039]">সর্বোচ্চ পণ্য (১–২৪)</span><input name="maxItems" type="number" min={1} max={24} defaultValue={section?.max_items ?? 8} className={field} /></label>
            <label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" name="isVisible" defaultChecked={section?.is_visible ?? true} className="h-4 w-4 accent-[#c2972b]" /> দেখান</label>
            {(!section || section.section_type === "custom_products") && (
                <label className="sm:col-span-2 lg:col-span-4">
                    <span className="mb-1 block text-xs text-[#766039]">হাতে বাছা পণ্যের SKU (শুধু &quot;হাতে বাছা&quot; ধরনের জন্য, ক্রম অনুযায়ী, কমা দিয়ে আলাদা)</span>
                    <textarea name="productSkus" rows={2} defaultValue={skus} className={field} />
                </label>
            )}
            <div className="sm:col-span-2 lg:col-span-4"><button type="submit" className={btn}>{section ? "আপডেট" : "সেকশন যোগ করুন"}</button></div>
        </form>
    );
}

export default async function AdminHomepage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
    await requirePermission("homepage.manage");
    const sp = await searchParams;
    const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
    const saved = one(sp.saved) === "1";
    const error = ERRORS[one(sp.error) ?? ""];

    const supabase = await createClient();
    const [{ data: sectionRows }, { data: bannerRows }, categories] = await Promise.all([
        supabase.from("homepage_sections").select("*, homepage_section_translations(*), homepage_section_products(sort_order, products(sku))").order("sort_order"),
        supabase.from("banners").select("id, placement, image_url, sort_order, is_active, banner_translations(locale, heading)").order("sort_order"),
        getAdminCategories(),
    ]);
    const sections = (sectionRows ?? []) as unknown as Section[];
    const banners = (bannerRows ?? []) as unknown as Banner[];

    return (
        <div className="space-y-10">
            <h1 className="text-2xl font-bold sm:text-3xl">হোমপেজ</h1>
            {saved && <p role="status" className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">সেভ হয়েছে।</p>}
            {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}

            <section className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h2 className="text-lg font-bold">ব্যানার</h2>
                        <p className="text-xs text-[#766039]">হিরো ব্যানার থাকলে সেগুলো স্লাইডার হিসেবে দেখাবে, না থাকলে আগের ডিফল্ট হিরো থাকবে।</p>
                    </div>
                    <Link href="/admin/homepage/banners/new" className={btn}>নতুন ব্যানার</Link>
                </div>
                {banners.length === 0 ? (
                    <div className="rounded-2xl border border-[#d7ac3b]/25 bg-white/60 p-8 text-center text-sm text-[#766039]">এখনও কোনো ব্যানার নেই।</div>
                ) : (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {banners.map((b) => (
                            <div key={b.id} className="overflow-hidden rounded-2xl border border-[#d7ac3b]/25 bg-white/60">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={b.image_url} alt="" className="aspect-video w-full object-cover" />
                                <div className="space-y-2 p-3 text-sm">
                                    <p className="font-semibold">{b.banner_translations.find((t) => t.locale === "bn")?.heading || b.banner_translations[0]?.heading || "(শিরোনাম নেই)"}</p>
                                    <p className="text-xs text-[#766039]">{b.placement === "hero" ? "হিরো" : "প্রমো"} · ক্রম {b.sort_order} · {b.is_active ? "সক্রিয়" : "নিষ্ক্রিয়"}</p>
                                    <div className="flex gap-2">
                                        <Link href={`/admin/homepage/banners/${b.id}`} className="rounded-lg border border-[#d7ac3b]/30 bg-white/70 px-2.5 py-1 text-xs font-semibold text-[#766039] transition hover:border-[#d7ac3b]/70 hover:text-[#c2972b]">সম্পাদনা</Link>
                                        <form action={deleteBanner}>
                                            <input type="hidden" name="id" value={b.id} />
                                            <ConfirmButton message="এই ব্যানার মুছে ফেলবেন?" className="rounded-lg border border-red-200 bg-white/70 px-2.5 py-1 text-xs font-semibold text-red-700 transition hover:bg-red-50">মুছুন</ConfirmButton>
                                        </form>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            <section className="space-y-4">
                <div>
                    <h2 className="text-lg font-bold">পণ্যের সেকশন</h2>
                    <p className="text-xs text-[#766039]">হোমপেজে কোন সেকশন কোন ক্রমে, কী শিরোনামে দেখাবে তা এখান থেকে ঠিক করুন। কোনো পণ্য না থাকলে সেকশনটি নিজে থেকে লুকানো থাকে।</p>
                </div>
                {sections.map((s) => (
                    <div key={s.id} className="space-y-2">
                        <SectionForm section={s} categories={categories} />
                        <form action={deleteSection}>
                            <input type="hidden" name="id" value={s.id} />
                            <ConfirmButton message="এই সেকশন মুছে ফেলবেন?" className="text-xs font-semibold text-red-700 hover:underline">এই সেকশন মুছুন</ConfirmButton>
                        </form>
                    </div>
                ))}
                <h3 className="pt-2 text-sm font-bold">নতুন সেকশন</h3>
                <SectionForm categories={categories} />
            </section>
        </div>
    );
}

// Private per-request page.
export const instant = false;
