import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AuthForm from "@/components/front-end/auth/auth-form";
import PageFallback from "@/components/front-end/shared/page-fallback";
import { getSessionProfile, safeNext } from "@/lib/auth/session";
import type { RawSearchParams } from "@/lib/catalog/params";

export const metadata: Metadata = { title: "Sign in | Women's House", robots: { index: false } };

async function LoginContent({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
    const sp = await searchParams;
    const next = safeNext(Array.isArray(sp.next) ? sp.next[0] : sp.next);

    const session = await getSessionProfile();
    if (session) {
        const isAdmin = session.role === "super_admin" && session.isActive;
        redirect(isAdmin && (!next || next.startsWith("/account")) ? "/admin" : (next ?? "/account"));
    }

    return <AuthForm mode="login" next={next} />;
}

export default function LoginPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
    return (
        <Suspense fallback={<PageFallback />}>
            <LoginContent searchParams={searchParams} />
        </Suspense>
    );
}
