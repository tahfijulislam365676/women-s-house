import { Suspense } from "react";
import type { Metadata } from "next";
import TrackOrderForm from "@/components/front-end/orders/track-order-form";
import PageFallback from "@/components/front-end/shared/page-fallback";
import type { RawSearchParams } from "@/lib/catalog/params";

export const metadata: Metadata = { title: "Track Order | Women's House", robots: { index: false } };

async function TrackContent({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
    const sp = await searchParams;
    const raw = Array.isArray(sp.order) ? sp.order[0] : sp.order;
    const initial = raw && /^WH-\d{4,}$/.test(raw) ? raw : undefined;

    return <TrackOrderForm initialOrder={initial} />;
}

export default function TrackOrderPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
    return (
        <Suspense fallback={<PageFallback />}>
            <TrackContent searchParams={searchParams} />
        </Suspense>
    );
}
