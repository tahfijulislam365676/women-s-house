import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { getSupabaseEnv } from "./env";

/**
 * Supabase client that acts as the LOGGED-IN user (session kept in cookies).
 * Row Level Security applies, so a customer only sees their own rows and
 * only the Super Admin can manage everything.
 * Use it only in Server Components, Server Actions and Route Handlers.
 */
export async function createClient() {
    // Supabase reads the clock (session expiry), so this must wait for a real request.
    await connection();
    // Reading cookies first marks this render as per-request (never prerendered at build time).
    const cookieStore = await cookies();

    const env = getSupabaseEnv();
    if (!env) {
        throw new Error(
            "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local"
        );
    }

    return createServerClient(env.url, env.anonKey, {
        cookies: {
            getAll() {
                return cookieStore.getAll();
            },
            setAll(cookiesToSet) {
                try {
                    cookiesToSet.forEach(({ name, value, options }) =>
                        cookieStore.set(name, value, options)
                    );
                } catch {
                    // Called from a Server Component: the proxy refreshes the session instead.
                }
            },
        },
    });
}
