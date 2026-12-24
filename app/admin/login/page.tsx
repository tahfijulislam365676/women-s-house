import { Suspense } from "react";
import { redirect } from "next/navigation";
import AdminLoginForm from "@/components/admin/admin-login-form";
import PageFallback from "@/components/front-end/shared/page-fallback";
import { getSessionProfile } from "@/lib/auth/session";
import type { RawSearchParams } from "@/lib/catalog/params";

async function Content({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
    const sp = await searchParams;
    const session = await getSessionProfile();
    if (session?.role === "super_admin" && session.isActive) redirect("/admin");
    return <AdminLoginForm initialError={typeof sp.error === "string" ? sp.error : undefined} />;
}

export default function AdminLoginPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
    return (
        <main className="min-h-screen bg-linear-to-br from-[#fffaf0] via-white to-[#f8efd9] pt-12">
            <Suspense fallback={<PageFallback />}>
                <Content searchParams={searchParams} />
            </Suspense>
        </main>
    );
}
