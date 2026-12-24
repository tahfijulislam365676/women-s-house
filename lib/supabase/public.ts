import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseEnv } from "./env";

/**
 * Read-only client for PUBLIC data (products, categories, homepage...).
 * It uses the anon key, so Row Level Security decides what it may read.
 * It does not touch cookies, so it is safe inside cached server functions.
 */
export function createPublicClient(): SupabaseClient {
    const env = getSupabaseEnv();

    if (!env) {
        throw new Error(
            "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local"
        );
    }

    return createClient(env.url, env.anonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
    });
}
