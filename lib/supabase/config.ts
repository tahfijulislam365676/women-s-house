import { getSupabaseEnv } from "./env";

/** True when the Supabase URL and the public key are set in .env.local. */
export function isSupabaseConfigured(): boolean {
    return getSupabaseEnv() !== null;
}
