import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import ProfileForm from "@/components/front-end/account/profile-form";
import PageFallback from "@/components/front-end/shared/page-fallback";
import { getSessionProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "My Profile | Women's House", robots: { index: false } };

async function Content() {
    const session = await getSessionProfile();
    if (!session) redirect("/login?next=/account/profile");
    const supabase = await createClient();
    const { data } = await supabase.from("profiles").select("phone").eq("id", session.userId).maybeSingle();
    return <ProfileForm fullName={session.fullName ?? ""} phone={data?.phone ?? ""} email={session.email ?? ""} />;
}

export default function ProfilePage() {
    return <Suspense fallback={<PageFallback />}><Content /></Suspense>;
}
