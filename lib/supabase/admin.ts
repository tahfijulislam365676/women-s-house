import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * SERVER-ONLY client with the service-role key. It bypasses Row Level Security,
 * so use it ONLY inside server actions / route handlers, for things the browser
 * must never do itself (creating orders, order tracking by phone, payment webhooks).
 * Never import this from a "use client" file.
 */
export function createAdminClient() {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !serviceKey) {
        throw new Error(
            "SUPABASE_SERVICE_ROLE_KEY is not set. Add it to .env.local (server only, never share it)."
        );
    }
    return createClient(url, serviceKey, {
        auth: { persistSession: false, autoRefreshToken: false },
    });
}

/** True when the server key is missing or is not a real secret key (for example the example text). */
export function secretKeyMissing(): boolean {
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
    return !(key.startsWith("sb_secret_") || key.startsWith("eyJ"));
}
