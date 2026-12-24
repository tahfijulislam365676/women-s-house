"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "./session";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export type AuthState = { error?: string; info?: string };

const SITE_URL =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.NODE_ENV === "production" ? "https://womenshouse.shop" : "http://localhost:3000");

const email = z.string().trim().toLowerCase().email("email_invalid");
const password = z.string().min(8, "password_short").max(72, "invalid_input");

const loginSchema = z.object({ email, password });
const registerSchema = z.object({
    fullName: z.string().trim().min(2, "name_required").max(80, "invalid_input"),
    phone: z
        .string()
        .trim()
        .max(20, "invalid_input")
        .regex(/^[0-9+\-\s]*$/, "invalid_input")
        .optional(),
    email,
    password,
});

/** Visitors see a calm message; the owner (while developing) sees what is wrong. */
function notConfigured(): AuthState {
    return { error: process.env.NODE_ENV === "production" ? "not_configured" : "not_configured_dev" };
}

function firstError(error: z.ZodError): string {
    return error.issues[0]?.message ?? "invalid_input";
}

export async function login(_prev: AuthState, formData: FormData): Promise<AuthState> {
    const parsed = loginSchema.safeParse({
        email: formData.get("email"),
        password: formData.get("password"),
    });
    if (!parsed.success) return { error: firstError(parsed.error) };
    if (!isSupabaseConfigured()) return notConfigured();

    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
    if (error || !data.user) return { error: "auth_failed" };

    const next = safeNext(formData.get("next"));
    const { data: profile } = await supabase
        .from("profiles")
        .select("role, is_active")
        .eq("id", data.user.id)
        .maybeSingle();
    const isAdmin = profile?.role === "super_admin" && profile.is_active;
    if (next && !(isAdmin && next.startsWith("/account"))) redirect(next);
    redirect(isAdmin ? "/admin" : "/account");
}

/** Sign-in for /admin/login. Only an active admin keeps the session. */
export async function adminLogin(_prev: AuthState, formData: FormData): Promise<AuthState> {
    const parsed = loginSchema.safeParse({
        email: formData.get("email"),
        password: formData.get("password"),
    });
    if (!parsed.success) return { error: firstError(parsed.error) };
    if (!isSupabaseConfigured()) return notConfigured();

    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
    if (error || !data.user) return { error: "auth_failed" };

    const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role, is_active")
        .eq("id", data.user.id)
        .maybeSingle();

    const problem = profileError
        ? "db"
        : !profile
          ? "missing"
          : profile.role !== "super_admin"
            ? "not_admin"
            : !profile.is_active
              ? "inactive"
              : null;
    if (problem) {
        if (profileError) console.error("admin profile query failed:", profileError.code, profileError.message);
        await supabase.auth.signOut({ scope: "local" });
        return { error: problem };
    }
    redirect("/admin");
}

export async function adminLogout(): Promise<void> {
    const supabase = await createClient();
    await supabase.auth.signOut({ scope: "local" });
    redirect("/admin/login");
}

export async function register(_prev: AuthState, formData: FormData): Promise<AuthState> {
    const parsed = registerSchema.safeParse({
        fullName: formData.get("fullName"),
        phone: (formData.get("phone") as string | null) || undefined,
        email: formData.get("email"),
        password: formData.get("password"),
    });
    if (!parsed.success) return { error: firstError(parsed.error) };
    if (!isSupabaseConfigured()) return notConfigured();

    const supabase = await createClient();
    const { data, error } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: {
            emailRedirectTo: `${SITE_URL}/auth/callback?next=/account`,
            // Saved to the profile by the database trigger. The role is NEVER taken from here.
            data: { full_name: parsed.data.fullName, phone: parsed.data.phone ?? "" },
        },
    });
    if (error) return { error: "signup_failed" };

    // With "Confirm email" turned on, there is no session until the email is confirmed.
    if (!data.session) return { info: "confirm_email" };
    redirect("/account");
}

export async function logout(): Promise<void> {
    const supabase = await createClient();
    await supabase.auth.signOut();
    redirect("/");
}

/** Sends the password reset email. The answer is always the same, so nobody can probe which emails exist. */
export async function requestPasswordReset(_prev: AuthState, formData: FormData): Promise<AuthState> {
    const parsed = z.object({ email }).safeParse({ email: formData.get("email") });
    if (!parsed.success) return { error: firstError(parsed.error) };
    if (!isSupabaseConfigured()) return notConfigured();

    const supabase = await createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
        redirectTo: `${SITE_URL}/auth/callback?next=/reset-password`,
    });
    if (error) console.error("resetPasswordForEmail failed", error.message);
    return { info: "reset_sent" };
}

export async function updatePassword(_prev: AuthState, formData: FormData): Promise<AuthState> {
    const parsed = z.object({ password }).safeParse({ password: formData.get("password") });
    if (!parsed.success) return { error: firstError(parsed.error) };
    if (formData.get("confirm") !== parsed.data.password) return { error: "password_mismatch" };
    if (!isSupabaseConfigured()) return notConfigured();

    const supabase = await createClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { error: "session_expired" };

    const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
    if (error) return { error: "generic" };
    redirect("/account");
}
