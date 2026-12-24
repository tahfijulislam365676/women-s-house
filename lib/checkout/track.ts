"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { normalizePhone } from "./phone";

export type TrackedOrder = {
    order_number: string;
    status: string;
    payment_status: string;
    payment_method: string;
    grand_total: number;
    courier_name: string | null;
    tracking_id: string | null;
    placed_at: string;
    items: {
        name_bn: string | null;
        name_en: string | null;
        options: Record<string, string>;
        quantity: number;
        line_total: number;
        image_url: string | null;
    }[];
    history: { status: string; at: string }[];
};

export type TrackState = { error?: "invalid" | "notFound" | "generic"; order?: TrackedOrder };

/**
 * Looks up an order by order number AND the phone used when ordering.
 * Both must match, so nobody can browse other people's orders.
 */
export async function trackOrder(_prev: TrackState, formData: FormData): Promise<TrackState> {
    const orderNumber = String(formData.get("orderNumber") ?? "").trim().toUpperCase();
    const phone = normalizePhone(String(formData.get("phone") ?? ""));
    if (!/^WH-\d{4,}$/.test(orderNumber) || !phone) return { error: "invalid" };

    try {
        const admin = createAdminClient();
        const { data, error } = await admin.rpc("track_order", {
            p_order_number: orderNumber,
            p_phone: phone,
        });
        if (error) throw error;
        if (!data) return { error: "notFound" };
        return { order: data as TrackedOrder };
    } catch (error) {
        console.error("trackOrder failed", error);
        return { error: "generic" };
    }
}
