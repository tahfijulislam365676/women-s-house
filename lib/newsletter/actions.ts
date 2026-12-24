"use server";

import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";

export type NewsletterState = { status?: "ok" | "invalid" | "failed" };

const emailSchema = z.string().trim().toLowerCase().email().max(120);

/** Public sign-up. Runs on the server with the service key; the table has no public access. */
export async function subscribeNewsletter(_prev: NewsletterState, formData: FormData): Promise<NewsletterState> {
    // Hidden "website" field: real people leave it empty, simple bots fill it. Pretend success.
    if (String(formData.get("website") ?? "") !== "") return { status: "ok" };

    const parsed = emailSchema.safeParse(formData.get("email"));
    if (!parsed.success) return { status: "invalid" };

    try {
        const admin = createAdminClient();
        const { data: existing } = await admin
            .from("newsletter_subscribers")
            .select("id, is_active")
            .ilike("email", parsed.data)
            .maybeSingle();

        if (existing) {
            if (!existing.is_active) {
                await admin.from("newsletter_subscribers").update({ is_active: true, unsubscribed_at: null }).eq("id", existing.id);
            }
        } else {
            const { error } = await admin.from("newsletter_subscribers").insert({ email: parsed.data });
            if (error && error.code !== "23505") throw error;
        }
        return { status: "ok" };
    } catch (error) {
        console.error("subscribeNewsletter failed", error);
        return { status: "failed" };
    }
}

export async function unsubscribeNewsletter(_prev: NewsletterState, formData: FormData): Promise<NewsletterState> {
    const parsed = emailSchema.safeParse(formData.get("email"));
    if (!parsed.success) return { status: "invalid" };

    try {
        const admin = createAdminClient();
        await admin
            .from("newsletter_subscribers")
            .update({ is_active: false, unsubscribed_at: new Date().toISOString() })
            .ilike("email", parsed.data);
        return { status: "ok" }; // same answer whether or not the address was subscribed
    } catch (error) {
        console.error("unsubscribeNewsletter failed", error);
        return { status: "failed" };
    }
}
