import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AddressesView, { type SavedAddress } from "@/components/front-end/account/addresses-view";
import PageFallback from "@/components/front-end/shared/page-fallback";
import { getSessionProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import type { RawSearchParams } from "@/lib/catalog/params";

export const metadata: Metadata = { title: "My Addresses | Women's House", robots: { index: false } };

async function Content({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
    const sp = await searchParams;
    const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
    const session = await getSessionProfile();
    if (!session) redirect("/login?next=/account/addresses");

    const supabase = await createClient();
    const { data } = await supabase
        .from("addresses")
        .select("id, label, recipient_name, phone, district, area, address_line, is_default")
        .eq("user_id", session.userId)
        .order("is_default", { ascending: false })
        .order("created_at", { ascending: false });

    return <AddressesView addresses={(data ?? []) as SavedAddress[]} saved={one(sp.saved) === "1"} failed={one(sp.error) === "1"} />;
}

export default function AddressesPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
    return <Suspense fallback={<PageFallback />}><Content searchParams={searchParams} /></Suspense>;
}
