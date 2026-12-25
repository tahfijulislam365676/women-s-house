export type PaymentProviderId = "cod" | "bkash" | "nagad" | "online_gateway" | "sslcommerz" | "aamarpay";

export type PaymentOrder = { id: string; orderNumber: string; amount: number };

export type InitiateResult =
    | { kind: "none" } // nothing to do online (Cash on Delivery)
    | { kind: "redirect"; url: string; providerReference: string };

export type VerifyResult = {
    ok: boolean;
    transactionId?: string;
    amount?: number;
    raw?: unknown;
};

/** Every payment method implements this, so a new provider never changes the order system. */
export interface PaymentProvider {
    id: PaymentProviderId;
    /** True only when all required credentials exist in the environment. */
    isConfigured(): boolean;
    /** Server-side: start the payment with the provider. */
    initiate(order: PaymentOrder): Promise<InitiateResult>;
    /** Server-side: ask the PROVIDER whether the payment really succeeded. Never trust the browser. */
    verify(payload: unknown): Promise<VerifyResult>;
}

export class PaymentNotReadyError extends Error {
    constructor(provider: string) {
        super(
            `${provider} is not implemented yet. Add the merchant credentials, then implement it from the provider's official documentation (see docs/payments.md).`
        );
        this.name = "PaymentNotReadyError";
    }
}
