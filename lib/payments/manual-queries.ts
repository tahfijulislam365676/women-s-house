import { createPublicClient } from "@/lib/supabase/public";
import { parseMethods, type ManualMethod } from "./manual";

export async function getActiveMethods(): Promise<ManualMethod[]> {
    try {
        const { data } = await createPublicClient().from("site_settings").select("value").eq("key", "payment_methods").maybeSingle();
        return parseMethods(data?.value).filter((m) => m.active);
    } catch (error) {
        console.error("getActiveMethods failed", error);
        return [];
    }
}
