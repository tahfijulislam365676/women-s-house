import { requirePermission } from "@/lib/auth/session";
import type { RawSearchParams } from "@/lib/catalog/params";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

export default async function ActivityPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
    await requirePermission("audit_logs.view");
    const sp = await searchParams;
    const admin = typeof sp.admin === "string" && /^[0-9a-f-]{36}$/i.test(sp.admin) ? sp.admin : "";
    const supabase = await createClient();
    let query = supabase
        .from("admin_audit_logs")
        .select("id, admin_id, action, entity_type, entity_id, details, created_at")
        .order("created_at", { ascending: false })
        .limit(100);
    if (admin) query = query.eq("admin_id", admin);
    const [logs, people] = await Promise.all([query, supabase.from("profiles").select("id, full_name, email").eq("role", "super_admin")]);
    const names = new Map((people.data ?? []).map((p) => [p.id, p.full_name ?? p.email]));

    return (
        <div className="space-y-4">
            <h1 className="text-3xl font-bold">কার্যকলাপ</h1>
            <p className="text-sm text-[#766039]">সর্বশেষ ১০০টি। এখান থেকে কিছু বদলানো বা মোছা যায় না।</p>
            {logs.error && <p role="alert" className="text-sm text-red-700">তালিকা পড়া যায়নি।</p>}
            {(logs.data ?? []).length === 0 && <p className="text-sm">এখনও কোনো কার্যকলাপ নেই।</p>}
            <ul className="space-y-2">
                {(logs.data ?? []).map((l) => (
                    <li key={l.id} className="rounded-xl border border-[#d7ac3b]/25 bg-white/60 p-3 text-sm">
                        <strong>{names.get(l.admin_id) ?? "—"}</strong> · {l.action} · {l.entity_type} ·{" "}
                        {new Date(l.created_at).toLocaleString("bn-BD", { timeZone: "Asia/Dhaka" })}
                        {l.details && (
                            <details className="mt-1">
                                <summary className="cursor-pointer text-xs text-[#b58b2b]">বিস্তারিত</summary>
                                <pre className="overflow-x-auto text-xs">{JSON.stringify(l.details, null, 2)}</pre>
                            </details>
                        )}
                    </li>
                ))}
            </ul>
        </div>
    );
}
