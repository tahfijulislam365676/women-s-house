import type { PaymentProvider } from "../types";

/** Cash on Delivery: nothing to pay online; the order flow marks it paid when delivered. */
export const cod: PaymentProvider = {
    id: "cod",
    isConfigured: () => true,
    initiate: async () => ({ kind: "none" }),
    verify: async () => ({ ok: false }),
};
