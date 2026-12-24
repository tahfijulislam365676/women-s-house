"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export async function addNote(formData: FormData): Promise<void> {
    const note = z
        .object({ type: z.enum(["order", "customer"]), id: z.string().uuid(), body: z.string().trim().min(1).max(1000) })
        .safeParse(Object.fromEntries(formData));
    if (!note.success) return;
    const me = await requirePermission(note.data.type === "order" ? "orders.view" : "customers.view");
    const supabase = await createClient();
    const { error } = await supabase
        .from("admin_notes")
        .insert({ entity_type: note.data.type, entity_id: note.data.id, body: note.data.body, author_id: me.userId });
    if (error) console.error("addNote failed:", error.message);
    revalidatePath(`/admin/${note.data.type}s/${note.data.id}`);
}
