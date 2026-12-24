"use server";

import { z } from "zod";
import { updateTag } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getSessionProfile } from "@/lib/auth/session";

export type ReviewState = { loggedIn: boolean; eligible: boolean; reviewed: boolean };
export type SubmitReviewState = { status?: "ok" | "failed" | "already" | "notAllowed" };

/** Can the current visitor review this product? (Only customers who received it.) */
export async function getReviewState(productId: string): Promise<ReviewState> {
    const none = { loggedIn: false, eligible: false, reviewed: false };
    if (!z.string().uuid().safeParse(productId).success) return none;

    const session = await getSessionProfile();
    if (!session) return none;

    const supabase = await createClient();
    const [{ data: purchase }, { data: existing }] = await Promise.all([
        supabase
            .from("order_items")
            .select("id, orders!inner(status, user_id)")
            .eq("product_id", productId)
            .eq("orders.status", "delivered")
            .eq("orders.user_id", session.userId)
            .limit(1),
        supabase.from("reviews").select("id").eq("product_id", productId).eq("user_id", session.userId).maybeSingle(),
    ]);

    return { loggedIn: true, eligible: (purchase ?? []).length > 0, reviewed: Boolean(existing) };
}

export async function submitReview(_prev: SubmitReviewState, formData: FormData): Promise<SubmitReviewState> {
    const parsed = z
        .object({
            productId: z.string().uuid(),
            rating: z.coerce.number().int().min(1).max(5),
            comment: z.string().trim().max(2000),
        })
        .safeParse({
            productId: formData.get("productId"),
            rating: formData.get("rating"),
            comment: String(formData.get("comment") ?? "").replace(/[<>]/g, ""),
        });
    if (!parsed.success) return { status: "failed" };

    const session = await getSessionProfile();
    if (!session) return { status: "notAllowed" };

    const supabase = await createClient();
    // Row Level Security re-checks that this customer received the product.
    const { error } = await supabase.from("reviews").insert({
        product_id: parsed.data.productId,
        user_id: session.userId,
        rating: parsed.data.rating,
        comment: parsed.data.comment || null,
        status: "pending",
        is_verified_purchase: true,
    });
    if (error) {
        if (error.code === "23505") return { status: "already" };
        if (error.code === "42501") return { status: "notAllowed" };
        console.error("submitReview failed", error.message);
        return { status: "failed" };
    }
    updateTag("catalog");
    return { status: "ok" };
}
