import { requirePermission } from "@/lib/auth/session";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/format";
import ConfirmButton from "@/components/admin/confirm-button";
import {
    deleteProduct,
    duplicateProduct,
    setProductStatus,
} from "@/lib/admin/product-actions";
import type { RawSearchParams } from "@/lib/catalog/params";

const STATUS_LABEL: Record<string, string> = {
    draft: "ড্রাফট",
    active: "প্রকাশিত",
    archived: "আর্কাইভড",
};
const STATUS_STYLE: Record<string, string> = {
    draft: "bg-amber-100 text-amber-800",
    active: "bg-green-100 text-green-800",
    archived: "bg-gray-200 text-gray-700",
};

type Row = {
    id: string;
    sku: string;
    slug: string;
    price: number;
    discount_price: number | null;
    status: string;
    product_translations: { locale: string; name: string }[];
    product_variants: { stock_quantity: number; is_active: boolean }[];
    product_images: { url: string; is_primary: boolean }[];
};

const small =
    "rounded-lg border border-[#d7ac3b]/30 bg-white/70 px-2.5 py-1 text-xs font-semibold text-[#766039] transition hover:border-[#d7ac3b]/70 hover:text-[#c2972b] active:scale-95";

export default async function AdminProducts({
    searchParams,
}: {
    searchParams: Promise<RawSearchParams>;
}) {
    await requirePermission("products.view");
    const sp = await searchParams;
    const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
    const q = (first(sp.q) ?? "").replace(/[,()%*\\"]/g, " ").trim().slice(0, 60);
    const status = ["draft", "active", "archived"].includes(first(sp.status) ?? "")
        ? (first(sp.status) as string)
        : "";

    const supabase = await createClient();

    let query = supabase
        .from("products")
        .select(
            "id, sku, slug, price, discount_price, status, product_translations(locale, name), product_variants(stock_quantity, is_active), product_images(url, is_primary)"
        )
        .order("created_at", { ascending: false })
        .limit(200);

    if (status) query = query.eq("status", status);
    if (q) {
        const { data: matches } = await supabase
            .from("product_translations")
            .select("product_id")
            .ilike("name", `%${q}%`)
            .limit(200);
        const ids = ((matches ?? []) as { product_id: string }[]).map((m) => m.product_id);
        const parts = [`sku.ilike."%${q}%"`, `slug.ilike."%${q}%"`];
        if (ids.length) parts.push(`id.in.(${ids.join(",")})`);
        query = query.or(parts.join(","));
    }

    const { data, error } = await query;
    const rows = (data ?? []) as unknown as Row[];

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-2xl font-bold sm:text-3xl">পণ্য</h1>
                <Link
                    href="/admin/products/new"
                    className="rounded-xl bg-linear-to-r from-[#c2972b] to-[#e6c66f] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_3px_12px_rgba(180,135,35,0.18)] transition-all hover:shadow-[0_0_18px_rgba(215,172,59,0.35)] active:scale-95"
                >
                    নতুন পণ্য
                </Link>
            </div>

            <form method="GET" className="flex flex-wrap gap-3">
                <input
                    name="q"
                    defaultValue={q}
                    placeholder="নাম, SKU বা slug দিয়ে খুঁজুন"
                    className="min-w-60 flex-1 rounded-xl border border-[#d7ac3b]/30 bg-white/70 px-4 py-2 text-sm outline-none focus:border-[#d7ac3b] focus:ring-2 focus:ring-[#d7ac3b]/20"
                />
                <select
                    name="status"
                    defaultValue={status}
                    className="rounded-xl border border-[#d7ac3b]/30 bg-white/70 px-3 py-2 text-sm outline-none focus:border-[#d7ac3b]"
                >
                    <option value="">সব অবস্থা</option>
                    <option value="active">প্রকাশিত</option>
                    <option value="draft">ড্রাফট</option>
                    <option value="archived">আর্কাইভড</option>
                </select>
                <button type="submit" className={small + " px-4 py-2 text-sm"}>
                    খুঁজুন
                </button>
            </form>

            {error && (
                <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                    পণ্য আনা যায়নি: {error.message}
                </p>
            )}

            {rows.length === 0 && !error ? (
                <div className="rounded-2xl border border-[#d7ac3b]/25 bg-white/60 p-10 text-center text-sm text-[#766039]">
                    কোনো পণ্য পাওয়া যায়নি।
                </div>
            ) : (
                <div className="overflow-x-auto rounded-2xl border border-[#d7ac3b]/25 bg-white/60">
                    <table className="w-full min-w-190 text-left text-sm">
                        <thead className="border-b border-[#d7ac3b]/20 text-xs text-[#766039]">
                            <tr>
                                <th className="px-4 py-3">পণ্য</th>
                                <th className="px-4 py-3">দাম</th>
                                <th className="px-4 py-3">স্টক</th>
                                <th className="px-4 py-3">অবস্থা</th>
                                <th className="px-4 py-3">কাজ</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#d7ac3b]/15">
                            {rows.map((p) => {
                                const name =
                                    p.product_translations.find((t) => t.locale === "bn")?.name ||
                                    p.product_translations.find((t) => t.locale === "en")?.name ||
                                    p.sku;
                                const stock = p.product_variants
                                    .filter((v) => v.is_active)
                                    .reduce((s, v) => s + v.stock_quantity, 0);
                                const image =
                                    p.product_images.find((i) => i.is_primary)?.url ?? p.product_images[0]?.url;

                                return (
                                    <tr key={p.id} className="align-middle">
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-3">
                                                {image ? (
                                                    // eslint-disable-next-line @next/next/no-img-element
                                                    <img src={image} alt="" className="h-12 w-10 rounded-lg object-cover" />
                                                ) : (
                                                    <div className="h-12 w-10 rounded-lg bg-[#f5e9cc]" />
                                                )}
                                                <div className="min-w-0">
                                                    <Link href={`/admin/products/${p.id}`} className="font-semibold hover:text-[#c2972b]">
                                                        {name}
                                                    </Link>
                                                    <p className="text-xs text-[#766039]">{p.sku}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className="font-semibold text-[#a77b20]">
                                                {formatPrice(Number(p.discount_price ?? p.price))}
                                            </span>
                                            {p.discount_price !== null && (
                                                <span className="ml-2 text-xs text-[#9b8c72] line-through">
                                                    {formatPrice(Number(p.price))}
                                                </span>
                                            )}
                                        </td>
                                        <td className={`px-4 py-3 ${stock === 0 ? "font-semibold text-red-700" : ""}`}>{stock}</td>
                                        <td className="px-4 py-3">
                                            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLE[p.status]}`}>
                                                {STATUS_LABEL[p.status] ?? p.status}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex flex-wrap gap-1.5">
                                                <Link href={`/admin/products/${p.id}`} className={small}>
                                                    সম্পাদনা
                                                </Link>
                                                {p.status !== "active" && (
                                                    <form action={setProductStatus}>
                                                        <input type="hidden" name="id" value={p.id} />
                                                        <input type="hidden" name="status" value="active" />
                                                        <button type="submit" className={small}>প্রকাশ</button>
                                                    </form>
                                                )}
                                                {p.status === "active" && (
                                                    <form action={setProductStatus}>
                                                        <input type="hidden" name="id" value={p.id} />
                                                        <input type="hidden" name="status" value="draft" />
                                                        <button type="submit" className={small}>ড্রাফটে নিন</button>
                                                    </form>
                                                )}
                                                {p.status !== "archived" && (
                                                    <form action={setProductStatus}>
                                                        <input type="hidden" name="id" value={p.id} />
                                                        <input type="hidden" name="status" value="archived" />
                                                        <button type="submit" className={small}>আর্কাইভ</button>
                                                    </form>
                                                )}
                                                <form action={duplicateProduct}>
                                                    <input type="hidden" name="id" value={p.id} />
                                                    <button type="submit" className={small}>কপি</button>
                                                </form>
                                                <form action={deleteProduct}>
                                                    <input type="hidden" name="id" value={p.id} />
                                                    <ConfirmButton
                                                        message="এই পণ্যটি সম্পূর্ণ মুছে ফেলবেন? এটা ফেরানো যাবে না।"
                                                        className="rounded-lg border border-red-200 bg-white/70 px-2.5 py-1 text-xs font-semibold text-red-700 transition hover:bg-red-50 active:scale-95"
                                                    >
                                                        মুছুন
                                                    </ConfirmButton>
                                                </form>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}

// Private per-request page.
export const instant = false;
