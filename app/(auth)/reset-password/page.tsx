import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import PasswordForm from "@/components/front-end/auth/password-form";
import PageFallback from "@/components/front-end/shared/page-fallback";
import { getSessionProfile } from "@/lib/auth/session";

export const metadata: Metadata = { title: "New password | Women's House", robots: { index: false } };

async function ResetContent() {
    // The reset email link signs the person in first (see /auth/callback), then sends them here.
    if (!(await getSessionProfile())) redirect("/forgot-password");
    return <PasswordForm mode="reset" />;
}

export default function ResetPasswordPage() {
    return (
        <Suspense fallback={<PageFallback />}>
            <ResetContent />
        </Suspense>
    );
}
