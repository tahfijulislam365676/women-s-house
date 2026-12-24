import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AccountSummary, { type AccountOrder } from "@/components/front-end/auth/account-summary";
import PageFallback from "@/components/front-end/shared/page-fallback";
import { getSessionProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "My Account | Women's House", robots: { index: false } };

async function AccountContent() {
    const session = await getSessionProfile();
    if (!session) redirect("/login?next=/account");

    // Only this person's own orders (RLS also enforces it; the filter keeps an admin's list personal).
    const supabase = await createClient();
    const { data } = await supabase
        .from("orders")
        .select("id, order_number, status, payment_status, grand_total, placed_at")
        .eq("user_id", session.userId)
        .order("placed_at", { ascending: false })
        .limit(30);

    return (
        <AccountSummary
            name={session.fullName}
            email={session.email}
            isAdmin={session.role === "super_admin" && session.isActive}
            orders={(data ?? []) as AccountOrder[]}
        />
    );
}

export default function AccountPage() {
    return (
        <Suspense fallback={<PageFallback />}>
            <AccountContent />
        </Suspense>
    );
}
