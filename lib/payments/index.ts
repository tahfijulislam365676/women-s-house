import { bkash } from "./providers/bkash";
import { cod } from "./providers/cod";
import { nagad } from "./providers/nagad";
import type { PaymentProvider, PaymentProviderId } from "./types";

const providers: Partial<Record<PaymentProviderId, PaymentProvider>> = { cod, bkash, nagad };

export function getPaymentProvider(id: string): PaymentProvider | null {
    return providers[id as PaymentProviderId] ?? null;
}
