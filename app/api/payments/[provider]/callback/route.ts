import { connection, NextResponse } from "next/server";
import { getPaymentProvider } from "@/lib/payments";

/**
 * Landing place for payment-provider callbacks / webhooks.
 * Until a provider is implemented this answers 501 and changes nothing.
 * When implementing: call provider.verify(), then recordVerifiedPayment() (lib/payments/record.ts).
 */
async function handle(provider: string) {
    await connection();
    const impl = getPaymentProvider(provider);
    if (!impl || provider === "cod") return NextResponse.json({ error: "Unknown provider" }, { status: 404 });
    return NextResponse.json({ error: "Not implemented. See docs/payments.md" }, { status: 501 });
}

export async function GET(_request: Request, ctx: { params: Promise<{ provider: string }> }) {
    return handle((await ctx.params).provider);
}
export async function POST(_request: Request, ctx: { params: Promise<{ provider: string }> }) {
    return handle((await ctx.params).provider);
}
