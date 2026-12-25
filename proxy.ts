import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseEnv } from "@/lib/supabase/env";

/**
 * Keeps the login session fresh and sends visitors without a session
 * away from private pages. Role checks (Super Admin) happen again on the
 * server in every admin page and action: this is only the first gate.
 */
export async function proxy(request: NextRequest) {
    let response = NextResponse.next({ request });

    const env = getSupabaseEnv();
    if (!env) return response;

    const supabase = createServerClient(env.url, env.anonKey, {
        cookies: {
            getAll() {
                return request.cookies.getAll();
            },
            setAll(cookiesToSet) {
                cookiesToSet.forEach(({ name, value }) =>
                    request.cookies.set(name, value)
                );
                response = NextResponse.next({ request });
                cookiesToSet.forEach(({ name, value, options }) =>
                    response.cookies.set(name, value, options)
                );
            },
        },
    });

    // getClaims() checks the token locally when the project uses asymmetric signing keys.
    const { data } = await supabase.auth.getClaims();
    const user = data?.claims.sub;

    const path = request.nextUrl.pathname;
    const isPrivate =
        path.startsWith("/admin") ||
        path.startsWith("/account");

    if (isPrivate && path !== "/admin/login" && path !== "/admin/setup" && !user) {
        const loginUrl = request.nextUrl.clone();
        const isAdminPath = path === "/admin" || path.startsWith("/admin/");
        loginUrl.pathname = isAdminPath ? "/admin/login" : "/login";
        loginUrl.search = isAdminPath ? "" : `?next=${encodeURIComponent(path)}`;
        const redirectResponse = NextResponse.redirect(loginUrl);
        response.cookies.getAll().forEach((cookie) => redirectResponse.cookies.set(cookie));
        return redirectResponse;
    }

    return response;
}

export const config = {
    matcher: ["/admin/:path*", "/account/:path*", "/login", "/register"],
};
