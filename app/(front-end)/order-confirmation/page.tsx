import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Confirmation from "@/components/front-end/checkout/confirmation";
import PageFallback from "@/components/front-end/shared/page-fallback";
import type { RawSearchParams } from "@/lib/catalog/params";

export const metadata: Metadata = { title: "Order placed | Women's House", robots: { index: false } };

async function ConfirmationContent({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
    const sp = await searchParams;
    const raw = Array.isArray(sp.order) ? sp.order[0] : sp.order;
    if (!raw || !/^WH-\d{4,}$/.test(raw)) redirect("/");

    return (
        <>
            {sp.payment === "failed" && (
                <p role="alert" className="mx-auto mt-6 max-w-xl rounded-lg bg-red-50 p-4 text-center text-red-700">
                    অর্ডার {raw} জমা হয়েছে, কিন্তু পেমেন্ট সম্পন্ন হয়নি। আবার অর্ডার করবেন না, আমাদের সাথে যোগাযোগ করুন।
                    <br />Your order was saved, but the payment was not completed. Please contact us.
                </p>
            )}
            <Confirmation orderNumber={raw} />
        </>
    );
}

export default function OrderConfirmationPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
    return (
        <Suspense fallback={<PageFallback />}>
            <ConfirmationContent searchParams={searchParams} />
        </Suspense>
    );
}
