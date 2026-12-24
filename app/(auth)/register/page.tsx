import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AuthForm from "@/components/front-end/auth/auth-form";
import PageFallback from "@/components/front-end/shared/page-fallback";
import { getSessionProfile } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Create account | Women's House", robots: { index: false } };

async function RegisterContent() {
    if (await getSessionProfile()) redirect("/account");
    return <AuthForm mode="register" />;
}

export default function RegisterPage() {
    return (
        <Suspense fallback={<PageFallback />}>
            <RegisterContent />
        </Suspense>
    );
}
