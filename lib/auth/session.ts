import { LEGACY_PERMISSIONS } from "@/lib/admin/permissions";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export type SessionProfile = {
    userId: string;
    email: string | null;
    fullName: string | null;
    role: "customer" | "super_admin";
    isActive: boolean;
    isOwner: boolean;
    permissions: string[];
    profileStatus: "ok" | "missing" | "error";
};

/** The logged-in user and their profile, or null for visitors. */
// cache(): the layout and the page of one request share a single lookup.
export const getSessionProfile = cache(async (): Promise<SessionProfile | null> => {
    if (!isSupabaseConfigured()) return null;

    const supabase = await createClient();
    const { data: auth } = await supabase.auth.getClaims();
    if (!auth) return null;
    const user = { id: auth.claims.sub, email: auth.claims.email };

    // Ask for everything at once instead of one query after another.
    const [{ data: profile, error }, owner, mine] = await Promise.all([
        supabase.from("profiles").select("full_name, email, role, is_active").eq("id", user.id).maybeSingle(),
        supabase.from("profiles").select("is_owner").eq("id", user.id).maybeSingle(),
        supabase.rpc("my_permissions"),
    ]);
    if (error) console.error("profile query failed:", error.code, error.message);

    let isOwner = false;
    let permissions: string[] = [];
    if (profile?.role === "super_admin") {
        // 42703 = column not there yet (migration 009 not run): the only admin is the owner.
        isOwner = owner.error ? owner.error.code === "42703" : owner.data?.is_owner === true;
        const missing = mine.error?.code === "PGRST202" || mine.error?.code === "42883";
        // Any other error gives no permissions at all.
        permissions = missing ? LEGACY_PERMISSIONS : ((mine.data ?? []) as string[]);
    }

    return {
        permissions,
        isOwner,
        userId: user.id,
        email: profile?.email ?? user.email ?? null,
        fullName: profile?.full_name ?? null,
        role: profile?.role === "super_admin" ? "super_admin" : "customer",
        isActive: profile?.is_active ?? true,
        profileStatus: error ? "error" : profile ? "ok" : "missing",
    };
});

/** Use at the top of every admin page and every admin action. */
export async function requireAdmin(): Promise<SessionProfile> {
    const session = await getSessionProfile();
    if (!session) redirect("/admin/login");
    if (session.profileStatus !== "ok") redirect(`/admin/login?error=${session.profileStatus}`);
    if (!session.isActive) redirect("/admin/login?error=inactive");
    if (session.role !== "super_admin") redirect("/");
    return session;
}

/** Only allow redirecting to a path on this website. */
export function safeNext(value: FormDataEntryValue | string | null | undefined): string | null {
    if (typeof value !== "string") return null;
    if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return null;
    return value;
}

export function can(session: { isOwner: boolean; permissions: string[] }, permission: string): boolean {
    return session.isOwner || session.permissions.includes(permission);
}

/** Server-side gate for admin pages and actions. */
export async function requirePermission(permission: string) {
    const session = await requireAdmin();
    if (!can(session, permission)) redirect("/admin/denied");
    return session;
}
