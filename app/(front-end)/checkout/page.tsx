import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import CheckoutForm from "@/components/front-end/checkout/checkout-form";
import PageFallback from "@/components/front-end/shared/page-fallback";
import { getActiveMethods } from "@/lib/payments/manual-queries";

export const metadata: Metadata = { title: "Checkout | Women's House", robots: { index: false } };
export const instant = false;

async function Checkout() {
    await connection(); // payment methods are read fresh for every visit
    return <CheckoutForm methods={await getActiveMethods()} />;
}

export default function CheckoutPage() {
    return (
        <Suspense fallback={<PageFallback />}>
            <Checkout />
        </Suspense>
    );
}
