"use server";

import { timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { ROLE_LABEL, type RoleKey } from "@/lib/admin/permissions";
import { requireAdmin, requirePermission } from "@/lib/auth/session";
import { createAdminClient, secretKeyMissing } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type AccountState = { error?: string; ok?: string };

const account = z.object({
    fullName: z.string().trim().min(2, "নাম লিখুন।").max(100),
    email: z.string().trim().toLowerCase().email("সঠিক ইমেইল দিন।"),
    password: z.string().min(10, "পাসওয়ার্ড কমপক্ষে ১০ অক্ষরের হতে হবে।").max(72),
});

const roleKey = z.enum(Object.keys(ROLE_LABEL) as [RoleKey, ...RoleKey[]]);

async function createAccount(input: z.infer<typeof account>, role: RoleKey, active: boolean): Promise<{ error?: string; id?: string }> {
    if (secretKeyMissing()) return { error: "সার্ভারে Supabase secret key নেই বা ভুল। SUPABASE_SERVICE_ROLE_KEY ঠিক করে সার্ভার আবার চালু করুন।" };
    const db = createAdminClient();
    const { data, error } = await db.auth.admin.createUser({
        email: input.email,
        password: input.password,
        email_confirm: true,
        user_metadata: { full_name: input.fullName },
    });
    if (error || !data.user) {
        console.error("createUser failed:", error?.message);
        return { error: "অ্যাকাউন্ট তৈরি হয়নি। ইমেইলটি আগে থেকে থাকলে অন্য ইমেইল দিন।" };
    }
    const saved = await db.from("profiles").upsert({
        id: data.user.id,
        email: input.email,
        full_name: input.fullName,
        role: "super_admin",
        admin_role: role,
        is_owner: role === "super_admin",
        is_active: active,
    });
    if (saved.error) {
        console.error("admin profile save failed:", saved.error.message);
        await db.auth.admin.deleteUser(data.user.id);
        return { error: "সেভ হয়নি। Supabase-এ 009 ও 010 migration চালানো আছে কি না দেখুন।" };
    }
    return { id: data.user.id };
}

async function audit(adminId: string, action: string, entityId: string, details: object) {
    const { error } = await createAdminClient()
        .from("admin_audit_logs")
        .insert({ admin_id: adminId, action, entity_type: "admin", entity_id: entityId, details });
    if (error) console.error("audit failed:", error.message);
}

/** First Super Admin. Works only while no admin exists, and needs ADMIN_SETUP_KEY. */
export async function setupOwner(_prev: AccountState, formData: FormData): Promise<AccountState> {
    const expected = Buffer.from(process.env.ADMIN_SETUP_KEY ?? "");
    const given = Buffer.from(String(formData.get("setupKey") ?? ""));
    if (expected.length < 16) return { error: "সার্ভারে ADMIN_SETUP_KEY (কমপক্ষে ১৬ অক্ষর) সেট করা নেই।" };
    if (given.length !== expected.length || !timingSafeEqual(given, expected)) return { error: "Setup key ভুল।" };

    const parsed = account.safeParse(Object.fromEntries(formData));
    if (!parsed.success) return { error: parsed.error.issues[0].message };

    const admins = await createAdminClient()
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("role", "super_admin");
    if (admins.error || admins.count === null) return { error: "ডাটাবেস পড়া যায়নি। secret key ও migration পরীক্ষা করুন।" };
    if (admins.count > 0) return { error: "অ্যাডমিন আগে থেকেই আছে। লগইন পেজ ব্যবহার করুন।" };

    const made = await createAccount(parsed.data, "super_admin", true);
    if (made.error) return { error: made.error };
    redirect("/admin/login");
}

export async function createAdmin(_prev: AccountState, formData: FormData): Promise<AccountState> {
    const me = await requirePermission("admins.create");
    const parsed = account.safeParse(Object.fromEntries(formData));
    if (!parsed.success) return { error: parsed.error.issues[0].message };
    const role = roleKey.safeParse(formData.get("role"));
    if (!role.success) return { error: "Role বাছাই করুন।" };
    if (role.data === "super_admin" && (!me.isOwner || formData.get("confirmSuper") !== "yes"))
        return { error: "আরেকজন সুপার অ্যাডমিন বানাতে নিশ্চিতকরণ বক্সে টিক দিন।" };

    const active = formData.get("status") !== "inactive";
    const made = await createAccount(parsed.data, role.data, active);
    if (made.error || !made.id) return { error: made.error };
    await audit(me.userId, "admin_created", made.id, { email: parsed.data.email, role: role.data, active });
    revalidatePath("/admin/admins");
    return { ok: "নতুন অ্যাডমিন তৈরি হয়েছে।" };
}

export async function updateAdmin(formData: FormData): Promise<void> {
    const change = z.enum(["name", "role", "activate", "deactivate"]).parse(formData.get("change"));
    const needed = change === "name" ? "admins.update" : change === "role" ? "admins.assign_role" : "admins.deactivate";
    const me = await requirePermission(needed);
    const id = z.string().uuid().parse(formData.get("id"));
    if (id === me.userId) redirect("/admin/admins?error=self"); // nobody changes their own access

    const db = createAdminClient();
    const before = await db.from("profiles").select("full_name, admin_role, is_owner, is_active").eq("id", id).eq("role", "super_admin").maybeSingle();
    if (!before.data) redirect("/admin/admins?error=save");
    if (before.data.is_owner && !me.isOwner) redirect("/admin/denied");

    let patch: Record<string, unknown>;
    if (change === "name") patch = { full_name: z.string().trim().min(2).max(100).parse(formData.get("fullName")) };
    else if (change === "role") {
        const role = roleKey.parse(formData.get("role"));
        if (role === "super_admin" && !me.isOwner) redirect("/admin/denied");
        patch = { admin_role: role, is_owner: role === "super_admin" };
    } else patch = { is_active: change === "activate" };

    const { error } = await db.from("profiles").update(patch).eq("id", id).eq("role", "super_admin");
    if (error) {
        console.error("updateAdmin failed:", error.message);
        redirect(`/admin/admins?error=${error.message.includes("LAST_SUPER_ADMIN") ? "last" : "save"}`);
    }
    await audit(me.userId, `admin_${change}`, id, { before: before.data, after: patch });
    revalidatePath("/admin/admins");
    redirect("/admin/admins?saved=1");
}

export async function changeMyPassword(_prev: AccountState, formData: FormData): Promise<AccountState> {
    const me = await requireAdmin();
    const current = String(formData.get("current") ?? "");
    const next = account.shape.password.safeParse(formData.get("password"));
    if (!next.success) return { error: next.error.issues[0].message };
    const supabase = await createClient();
    const check = await supabase.auth.signInWithPassword({ email: me.email ?? "", password: current });
    if (check.error) return { error: "বর্তমান পাসওয়ার্ড ভুল।" };
    const { error } = await supabase.auth.updateUser({ password: next.data });
    return error ? { error: "পাসওয়ার্ড বদলানো যায়নি।" } : { ok: "পাসওয়ার্ড বদলানো হয়েছে।" };
}
