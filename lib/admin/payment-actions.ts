"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requirePermission } from "@/lib/auth/session";
import { parseMethods } from "@/lib/payments/manual";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
    id: z.string().max(40),
    type: z.enum(["bkash", "nagad", "rocket", "bank"]),
    label: z.string().trim().min(2).max(60),
    account: z.string().trim().min(5).max(120),
    instructions: z.string().trim().max(400),
    sort: z.coerce.number().int().min(0).max(99),
});

export async function savePaymentMethod(formData: FormData): Promise<void> {
    await requirePermission("settings.manage");
    const supabase = await createClient();
    const current = await supabase.from("site_settings").select("value").eq("key", "payment_methods").maybeSingle();
    if (current.error) redirect("/admin/payments?error=1");
    let methods = parseMethods(current.data?.value);

    if (formData.get("remove")) {
        methods = methods.filter((m) => m.id !== formData.get("id"));
    } else {
        const parsed = schema.safeParse(Object.fromEntries(formData));
        if (!parsed.success) redirect("/admin/payments?error=1");
        const method = { ...parsed.data, id: parsed.data.id || crypto.randomUUID(), active: formData.get("active") === "on" };
        methods = [...methods.filter((m) => m.id !== method.id), method];
    }

    const { error } = await supabase.from("site_settings").upsert({ key: "payment_methods", value: methods, is_public: true });
    if (error) {
        console.error("savePaymentMethod failed:", error.message);
        redirect("/admin/payments?error=1");
    }
    revalidatePath("/admin/payments");
    redirect("/admin/payments?saved=1");
}
