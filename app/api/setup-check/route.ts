import { connection } from "next/server";
import { NextResponse } from "next/server";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { createPublicClient } from "@/lib/supabase/public";

/**
 * Setup helper for development: open http://localhost:3000/api/setup-check
 * It reports which settings were found (names only, never the values)
 * and whether the database tables exist. Disabled in production.
 */
export async function GET() {
    await connection();

    if (process.env.NODE_ENV === "production") {
        return new NextResponse("Not found", { status: 404 });
    }

    const env = {
        NEXT_PUBLIC_SUPABASE_URL: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL),
        publicKey: Boolean(getSupabaseEnv()),
        SUPABASE_SERVICE_ROLE_KEY: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
        NEXT_PUBLIC_SITE_URL: Boolean(process.env.NEXT_PUBLIC_SITE_URL),
    };

    let database: Record<string, unknown> = { checked: false };
    if (env.publicKey) {
        try {
            const supabase = createPublicClient();
            const [categories, settings] = await Promise.all([
                supabase.from("categories").select("id", { count: "exact", head: true }),
                supabase.from("site_settings").select("key", { count: "exact", head: true }),
            ]);
            database = {
                checked: true,
                categories: categories.error ? `ERROR: ${categories.error.message}` : categories.count,
                site_settings: settings.error ? `ERROR: ${settings.error.message}` : settings.count,
                hint: categories.error
                    ? "The tables are missing or the key is wrong. Run supabase/migrations 001-005 in the SQL Editor."
                    : "Database reachable. Expected: categories = 22, site_settings = 12.",
            };
        } catch (error) {
            database = { checked: true, error: String(error) };
        }
    }

    return NextResponse.json({ env, database });
}
