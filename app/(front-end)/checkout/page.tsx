import { listGateways } from "@/lib/payments/gateway";
import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import CheckoutForm from "@/components/front-end/checkout/checkout-form";
import PageFallback from "@/components/front-end/shared/page-fallback";

export const metadata: Metadata = { title: "Checkout | Women's House", robots: { index: false } };
export const instant = false;

async function Checkout() {
    await connection(); // payment methods are read fresh for every visit
    const gateways = await listGateways();
    return <CheckoutForm methods={[]} online={gateways.filter((g) => g.enabled).map((g) => ({ id: `gw_${g.id}`, label: g.label }))} />;
}

export default function CheckoutPage() {
    return (
        <Suspense fallback={<PageFallback />}>
            <Checkout />
        </Suspense>
    );
}
