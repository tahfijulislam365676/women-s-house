import { connection, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { confirmPayment, listGateways } from "@/lib/payments/gateway";
import { recordVerifiedPayment } from "@/lib/payments/record";

/** The customer (or the gateway) comes back here. Nothing sent is trusted: the gateway is asked. */
async function handle(request: Request, ctx: { params: Promise<{ provider: string }> }) {
    await connection();
    const { provider } = await ctx.params;
    const site = process.env.NEXT_PUBLIC_SITE_URL || "https://womenshouse.shop";
    const sent: Record<string, string> = Object.fromEntries(new URL(request.url).searchParams);
    if (request.method === "POST") {
        for (const [k, v] of await request.formData().catch(() => new FormData())) sent[k] = String(v);
    }
    const gateway = (await listGateways()).find((g) => g.id === provider);
    const reference = (provider === "bkash" ? sent.paymentID : sent.tran_id || sent.mer_txnid) ?? "";
    const back = (path: string) => NextResponse.redirect(`${site}${path}`, 303);
    if (!gateway || !reference) return back("/");

    const { data: payment } = await createAdminClient()
        .from("payments")
        .select("order_id, status, orders!inner(order_number)")
        .eq("provider", gateway.id)
        .eq("provider_reference", reference)
        .maybeSingle();
    if (!payment) return back("/");

    const { order_number } = [payment.orders].flat()[0] as { order_number: string };
    let paid = payment.status === "paid";
    if (!paid) {
        try {
            const result = await confirmPayment(gateway, reference, order_number, sent);
            if (result) {
                await recordVerifiedPayment({ orderId: payment.order_id, provider: gateway.id, ...result });
                paid = true;
            }
        } catch (error) {
            console.error("payment verification failed", gateway.id, order_number, error);
        }
    }
    return back(`/order-confirmation?order=${order_number}${paid ? "" : "&payment=failed"}`);
}

export const GET = handle;
export const POST = handle;
