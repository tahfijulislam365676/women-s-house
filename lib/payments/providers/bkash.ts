import { PaymentNotReadyError, type PaymentProvider } from "../types";

/**
 * bKash placeholder. NOT implemented on purpose: no endpoint or flow is guessed here.
 * When you have your merchant credentials, implement initiate() and verify() following
 * bKash's official developer documentation (server-side create -> redirect -> execute/verify).
 */
export const bkash: PaymentProvider = {
    id: "bkash",
    isConfigured: () =>
        Boolean(process.env.BKASH_APP_KEY && process.env.BKASH_APP_SECRET && process.env.BKASH_USERNAME && process.env.BKASH_PASSWORD && process.env.BKASH_BASE_URL),
    initiate: async () => {
        throw new PaymentNotReadyError("bKash");
    },
    verify: async () => {
        throw new PaymentNotReadyError("bKash");
    },
};
