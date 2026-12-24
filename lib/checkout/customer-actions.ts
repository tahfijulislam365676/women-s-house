"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getSessionProfile } from "@/lib/auth/session";

/** A logged-in customer cancels their own order (allowed while pending / confirmed). */
export async function cancelMyOrder(formData: FormData): Promise<void> {
    const session = await getSessionProfile();
    if (!session) redirect("/login?next=/account");

    const id = z.string().uuid().safeParse(formData.get("id"));
    if (!id.success) return;

    const supabase = await createClient();
    const { error } = await supabase.rpc("cancel_my_order", { p_order_id: id.data, p_note: null });
    if (error) console.error("cancel_my_order failed", error.message);
    redirect("/account");
}
