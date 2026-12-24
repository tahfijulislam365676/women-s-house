import AdminNotes from "@/components/admin/admin-notes";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/format";
import { STATUS_LABEL } from "@/lib/admin/labels";
import { setCustomerActive } from "@/lib/admin/misc-actions";
import type { RawSearchParams } from "@/lib/catalog/params";

export default async function AdminCustomerDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<RawSearchParams> }) {
    await requirePermission("customers.view");
    const { id } = await params;
    const sp = await searchParams;
    if (!z.string().uuid().safeParse(id).success) notFound();

    const supabase = await createClient();
    const [{ data: profile }, { data: orders }, { data: addresses }] = await Promise.all([
        supabase.from("profiles").select("id, full_name, email, phone, is_active, role, created_at").eq("id", id).eq("role", "customer").maybeSingle(),
        supabase.from("orders").select("id, order_number, status, grand_total, placed_at").eq("user_id", id).order("placed_at", { ascending: false }).limit(50),
        supabase.from("addresses").select("id, label, recipient_name, phone, district, area, address_line, is_default").eq("user_id", id),
    ]);
    if (!profile) notFound();

    const saved = (Array.isArray(sp.saved) ? sp.saved[0] : sp.saved) === "1";
    const orderRows = (orders ?? []) as { id: string; order_number: string; status: string; grand_total: number; placed_at: string }[];
    const addressRows = (addresses ?? []) as { id: string; label: string | null; recipient_name: string; phone: string; district: string; area: string | null; address_line: string; is_default: boolean }[];

    return (
        <div className="space-y-6">
            <div>
                <Link href="/admin/customers" className="text-xs text-[#766039] hover:text-[#c2972b]">← সব কাস্টমার</Link>
                <h1 className="text-2xl font-bold sm:text-3xl">{profile.full_name || "(নাম নেই)"}</h1>
                <p className="text-sm text-[#766039]">{profile.email} · {profile.phone} · যোগ দিয়েছেন {new Date(profile.created_at).toLocaleDateString("bn-BD")}</p>
            </div>
            {saved && <p role="status" className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">আপডেট হয়েছে।</p>}

            <section className="rounded-2xl border border-[#d7ac3b]/25 bg-white/60 p-5">
                <h2 className="mb-3 font-bold">অ্যাকাউন্ট: {profile.is_active ? "সক্রিয়" : "বন্ধ"}</h2>
                <form action={setCustomerActive}>
                    <input type="hidden" name="id" value={profile.id} />
                    <input type="hidden" name="active" value={profile.is_active ? "0" : "1"} />
                    <button type="submit" className="rounded-xl border border-[#d7ac3b]/40 bg-white/70 px-5 py-2 text-sm font-semibold text-[#766039] transition hover:border-[#d7ac3b]/70 hover:text-[#c2972b] active:scale-95">{profile.is_active ? "অ্যাকাউন্ট বন্ধ করুন" : "অ্যাকাউন্ট চালু করুন"}</button>
                </form>
            </section>

            <section className="rounded-2xl border border-[#d7ac3b]/25 bg-white/60 p-5">
                <h2 className="mb-3 font-bold">অর্ডার ({orderRows.length})</h2>
                {orderRows.length === 0 ? <p className="text-sm text-[#766039]">কোনো অর্ডার নেই।</p> : (
                    <ul className="divide-y divide-[#d7ac3b]/15 text-sm">
                        {orderRows.map((o) => (
                            <li key={o.id} className="flex items-center justify-between gap-3 py-2.5">
                                <Link href={`/admin/orders/${o.id}`} className="font-semibold hover:text-[#c2972b]">{o.order_number}</Link>
                                <span className="text-xs text-[#766039]">{new Date(o.placed_at).toLocaleDateString("bn-BD")} · {STATUS_LABEL[o.status] ?? o.status}</span>
                                <span className="font-semibold text-[#a77b20]">{formatPrice(Number(o.grand_total))}</span>
                            </li>
                        ))}
                    </ul>
                )}
            </section>

            <section className="rounded-2xl border border-[#d7ac3b]/25 bg-white/60 p-5">
                <h2 className="mb-3 font-bold">সংরক্ষিত ঠিকানা</h2>
                {addressRows.length === 0 ? <p className="text-sm text-[#766039]">কোনো ঠিকানা নেই।</p> : (
                    <ul className="space-y-2 text-sm text-[#766039]">
                        {addressRows.map((a) => (
                            <li key={a.id}><strong className="text-[#493b25]">{a.label || a.recipient_name}</strong>{a.is_default && " (ডিফল্ট)"}: {a.recipient_name}, {a.phone}, {a.address_line}{a.area && `, ${a.area}`}, {a.district}</li>
                        ))}
                    </ul>
                )}
            </section>
            <AdminNotes type="customer" id={id} />
        </div>
    );
}

// Private per-request page.
export const instant = false;
