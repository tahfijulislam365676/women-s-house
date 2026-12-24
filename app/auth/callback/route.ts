import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { safeNext } from "@/lib/auth/session";

/** Email links (confirm account, reset password) land here with a one-time code. */
export async function GET(request: NextRequest) {
    const { searchParams, origin } = request.nextUrl;
    const code = searchParams.get("code");
    const next = safeNext(searchParams.get("next")) ?? "/account";

    if (code && isSupabaseConfigured()) {
        const supabase = await createClient();
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (!error) return NextResponse.redirect(new URL(next, origin));
    }
    return NextResponse.redirect(new URL("/login", origin));
}
