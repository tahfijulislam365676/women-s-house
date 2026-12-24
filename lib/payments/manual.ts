// Send-money style payments: the shop adds its own numbers, the customer enters the transaction ID,
// and an admin checks it. No merchant API and no secrets are involved.
export type ManualMethod = {
    id: string;
    type: "bkash" | "nagad" | "rocket" | "bank";
    label: string;
    account: string;
    instructions: string;
    sort: number;
    active: boolean;
};

export const METHOD_TYPES = { bkash: "bKash", nagad: "Nagad", rocket: "Rocket", bank: "ব্যাংক" } as const;

/** Value stored on the order (database enum). */
export const ORDER_METHOD = { bkash: "bkash", nagad: "nagad", rocket: "online_gateway", bank: "online_gateway" } as const;

export function parseMethods(value: unknown): ManualMethod[] {
    if (!Array.isArray(value)) return [];
    return (value as ManualMethod[])
        .filter((m) => m && m.id && m.type in METHOD_TYPES && m.account)
        .sort((a, b) => a.sort - b.sort);
}
