import Link from "next/link";
import AccountForm from "@/components/admin/account-forms";
import ConfirmButton from "@/components/admin/confirm-button";
import { updateAdmin } from "@/lib/admin/account-actions";
import { ROLE_LABEL, type RoleKey } from "@/lib/admin/permissions";
import { can, requirePermission } from "@/lib/auth/session";
import type { RawSearchParams } from "@/lib/catalog/params";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

const box = "rounded-lg border border-[#d7ac3b]/40 bg-white/70 px-3 py-1.5 text-xs";
const ERRORS: Record<string, string> = {
    self: "নিজের Role বা অবস্থা নিজে বদলানো যায় না।",
    last: "শেষ সক্রিয় সুপার অ্যাডমিনকে সরানো যাবে না।",
    save: "সেভ হয়নি। আবার চেষ্টা করুন।",
};

export default async function AdminsPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
    const me = await requirePermission("admins.view");
    const sp = await searchParams;
    const q = typeof sp.q === "string" ? sp.q.trim().toLowerCase() : "";
    const role = typeof sp.role === "string" ? sp.role : "";
    const supabase = await createClient();
    const { data, error } = await supabase
        .from("profiles")
        .select("id, email, full_name, is_active, admin_role, created_at")
        .eq("role", "super_admin")
        .order("created_at");
    const rows = (data ?? []).filter(
        (a) => (!q || `${a.full_name ?? ""} ${a.email ?? ""}`.toLowerCase().includes(q)) && (!role || a.admin_role === role),
    );
    const roleOptions = Object.entries(ROLE_LABEL).map(([key, label]) => <option key={key} value={key}>{label}</option>);

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold">অ্যাডমিন</h1>
            {error && <p role="alert" className="text-sm text-red-700">তালিকা পড়া যায়নি। Supabase-এ 009 ও 010 migration চালান।</p>}
            {typeof sp.error === "string" && <p role="alert" className="text-sm text-red-700">{ERRORS[sp.error] ?? ERRORS.save}</p>}
            {sp.saved && <p role="status" className="text-sm text-green-700">সেভ হয়েছে।</p>}

            <form className="flex flex-wrap gap-2">
                <input name="q" defaultValue={q} placeholder="নাম বা ইমেইল" aria-label="খুঁজুন" className={box} />
                <select name="role" defaultValue={role} aria-label="Role" className={box}>
                    <option value="">সব Role</option>
                    {roleOptions}
                </select>
                <button type="submit" className={box}>খুঁজুন</button>
            </form>

            <ul className="space-y-3">
                {rows.map((a) => (
                    <li key={a.id} className="space-y-3 rounded-xl border border-[#d7ac3b]/25 bg-white/60 p-4 text-sm">
                        <p>
                            <strong>{a.full_name ?? a.email}</strong> · {a.email} · {ROLE_LABEL[a.admin_role as RoleKey] ?? a.admin_role} ·{" "}
                            {a.is_active ? "সক্রিয়" : "নিষ্ক্রিয়"} · যোগ: {new Date(a.created_at).toLocaleDateString("bn-BD", { timeZone: "Asia/Dhaka" })}
                        </p>
                        <div className="flex flex-wrap items-center gap-3">
                            {can(me, "audit_logs.view") && <Link href={`/admin/activity?admin=${a.id}`} className="text-xs font-semibold text-[#b58b2b]">কার্যকলাপ দেখুন</Link>}
                            {a.id !== me.userId && me.isOwner && (
                                <>
                                    <form action={updateAdmin} className="flex gap-2">
                                        <input type="hidden" name="id" value={a.id} />
                                        <input name="fullName" defaultValue={a.full_name ?? ""} required minLength={2} aria-label="নাম" className={box} />
                                        <button name="change" value="name" className={box}>নাম সেভ</button>
                                    </form>
                                    <form action={updateAdmin} className="flex gap-2">
                                        <input type="hidden" name="id" value={a.id} />
                                        <input type="hidden" name="change" value="role" />
                                        <select name="role" defaultValue={a.admin_role ?? ""} aria-label="Role" className={box}>{roleOptions}</select>
                                        <ConfirmButton message="Role বদলাবেন?" className={box}>Role সেভ</ConfirmButton>
                                    </form>
                                    <form action={updateAdmin}>
                                        <input type="hidden" name="id" value={a.id} />
                                        <input type="hidden" name="change" value={a.is_active ? "deactivate" : "activate"} />
                                        <ConfirmButton message={a.is_active ? "এই অ্যাডমিনকে নিষ্ক্রিয় করবেন?" : "আবার সক্রিয় করবেন?"} className={box}>
                                            {a.is_active ? "নিষ্ক্রিয় করুন" : "সক্রিয় করুন"}
                                        </ConfirmButton>
                                    </form>
                                </>
                            )}
                        </div>
                    </li>
                ))}
            </ul>
            {can(me, "admins.create") && (
                <>
                    <h2 className="text-xl font-bold">নতুন অ্যাডমিন</h2>
                    <AccountForm kind="create" />
                </>
            )}
        </div>
    );
}
