import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { PaymentProviderId } from "./types";

/**
 * Call this ONLY after the provider itself has confirmed the payment (provider.verify()).
 * It is safe to call twice (idempotent), checks the amount, and refuses a transaction id that was already used.
 */
export async function recordVerifiedPayment(input: {
    orderId: string;
    provider: PaymentProviderId;
    transactionId: string;
    amount: number;
    raw?: unknown;
}): Promise<{ alreadyPaid: boolean }> {
    const admin = createAdminClient();

    const { data: payment, error } = await admin
        .from("payments")
        .select("id, status, amount")
        .eq("order_id", input.orderId)
        .eq("provider", input.provider)
        .maybeSingle();
    if (error || !payment) throw new Error("Payment record not found");
    if (payment.status === "paid") return { alreadyPaid: true };
    if (Math.abs(Number(payment.amount) - input.amount) > 0.001) throw new Error("Paid amount does not match the order");

    const { error: updateError } = await admin
        .from("payments")
        .update({ status: "paid", transaction_id: input.transactionId, verified_at: new Date().toISOString() })
        .eq("id", payment.id)
        .eq("status", "pending");
    // 23505: this provider transaction id was already used for another payment
    if (updateError) throw new Error(updateError.code === "23505" ? "Transaction already used" : updateError.message);

    await admin.from("orders").update({ payment_status: "paid" }).eq("id", input.orderId);
    await admin.from("payment_events").insert({
        payment_id: payment.id,
        status: "paid",
        note: "Verified with provider",
        raw_payload: input.raw ?? null,
    });
    return { alreadyPaid: false };
}
