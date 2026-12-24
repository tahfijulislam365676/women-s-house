/**
 * Reads the Supabase URL and the browser-safe key.
 * Supabase now calls it the "publishable" key; older projects call it the "anon" key.
 * Both variable names are accepted.
 */
export function getSupabaseEnv(): { url: string; anonKey: string } | null {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey =
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    return url && anonKey ? { url, anonKey } : null;
}
