import { PaymentNotReadyError, type PaymentProvider } from "../types";

/** Nagad placeholder. Same rule as bKash: implement from Nagad's official documentation once you have credentials. */
export const nagad: PaymentProvider = {
    id: "nagad",
    isConfigured: () =>
        Boolean(process.env.NAGAD_MERCHANT_ID && process.env.NAGAD_PUBLIC_KEY && process.env.NAGAD_PRIVATE_KEY && process.env.NAGAD_BASE_URL),
    initiate: async () => {
        throw new PaymentNotReadyError("Nagad");
    },
    verify: async () => {
        throw new PaymentNotReadyError("Nagad");
    },
};
