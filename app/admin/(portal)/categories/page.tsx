import { requirePermission } from "@/lib/auth/session";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import ConfirmButton from "@/components/admin/confirm-button";
import { deleteCategory } from "@/lib/admin/category-actions";
import type { RawSearchParams } from "@/lib/catalog/params";

type Row = {
    id: string;
    parent_id: string | null;
    slug: string;
    sort_order: number;
    is_active: boolean;
    category_translations: { locale: string; name: string }[];
};

const ERRORS: Record<string, string> = {
    children: "এই ক্যাটাগরির সাবক্যাটাগরি আছে। আগে সেগুলো মুছুন বা সরান।",
    products: "এই ক্যাটাগরিতে পণ্য আছে। আগে পণ্যগুলো অন্য ক্যাটাগরিতে নিন, অথবা ক্যাটাগরিটি নিষ্ক্রিয় করুন।",
    failed: "মোছা যায়নি।",
};

export default async function AdminCategories({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
    await requirePermission("categories.manage");
    const sp = await searchParams;
    const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
    const error = ERRORS[one(sp.error) ?? ""];
    const saved = one(sp.saved) === "1";

    const supabase = await createClient();
    const [{ data }, { data: productRows }] = await Promise.all([
        supabase.from("categories").select("id, parent_id, slug, sort_order, is_active, category_translations(locale, name)").order("sort_order"),
        supabase.from("products").select("category_id, subcategory_id").limit(5000),
    ]);
    const rows = (data ?? []) as unknown as Row[];
    const counts = new Map<string, number>();
    for (const p of (productRows ?? []) as { category_id: string | null; subcategory_id: string | null }[]) {
        for (const id of new Set([p.category_id, p.subcategory_id])) if (id) counts.set(id, (counts.get(id) ?? 0) + 1);
    }

    const name = (r: Row) => r.category_translations.find((t) => t.locale === "bn")?.name || r.category_translations[0]?.name || r.slug;
    const parents = rows.filter((r) => !r.parent_id);
    const ordered = parents.flatMap((p) => [p, ...rows.filter((c) => c.parent_id === p.id)]);

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-2xl font-bold sm:text-3xl">ক্যাটাগরি</h1>
                <Link href="/admin/categories/new" className="rounded-xl bg-linear-to-r from-[#c2972b] to-[#e6c66f] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_3px_12px_rgba(180,135,35,0.18)] transition-all hover:shadow-[0_0_18px_rgba(215,172,59,0.35)] active:scale-95">নতুন ক্যাটাগরি</Link>
            </div>
            {saved && <p role="status" className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">সেভ হয়েছে।</p>}
            {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}

            <div className="overflow-x-auto rounded-2xl border border-[#d7ac3b]/25 bg-white/60">
                <table className="w-full min-w-150 text-left text-sm">
                    <thead className="border-b border-[#d7ac3b]/20 text-xs text-[#766039]">
                        <tr><th className="px-4 py-3">নাম</th><th className="px-4 py-3">Slug</th><th className="px-4 py-3">পণ্য</th><th className="px-4 py-3">অবস্থা</th><th className="px-4 py-3">কাজ</th></tr>
                    </thead>
                    <tbody className="divide-y divide-[#d7ac3b]/15">
                        {ordered.map((c) => (
                            <tr key={c.id}>
                                <td className={`px-4 py-3 ${c.parent_id ? "pl-10 text-[#766039]" : "font-semibold"}`}>{c.parent_id && "└ "}{name(c)}</td>
                                <td className="px-4 py-3 text-xs text-[#766039]">{c.slug}</td>
                                <td className="px-4 py-3">{counts.get(c.id) ?? 0}</td>
                                <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${c.is_active ? "bg-green-100 text-green-800" : "bg-gray-200 text-gray-700"}`}>{c.is_active ? "সক্রিয়" : "নিষ্ক্রিয়"}</span></td>
                                <td className="px-4 py-3">
                                    <div className="flex gap-1.5">
                                        <Link href={`/admin/categories/${c.id}`} className="rounded-lg border border-[#d7ac3b]/30 bg-white/70 px-2.5 py-1 text-xs font-semibold text-[#766039] transition hover:border-[#d7ac3b]/70 hover:text-[#c2972b]">সম্পাদনা</Link>
                                        <form action={deleteCategory}>
                                            <input type="hidden" name="id" value={c.id} />
                                            <ConfirmButton message="এই ক্যাটাগরি মুছে ফেলবেন?" className="rounded-lg border border-red-200 bg-white/70 px-2.5 py-1 text-xs font-semibold text-red-700 transition hover:bg-red-50">মুছুন</ConfirmButton>
                                        </form>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

// Private per-request page.
export const instant = false;
