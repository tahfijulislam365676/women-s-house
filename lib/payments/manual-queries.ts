import type { ManualMethod } from "./manual";

/** The send-money numbers were removed from the dashboard and checkout. */
export async function getActiveMethods(): Promise<ManualMethod[]> {
    return [];
}
