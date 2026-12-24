"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getSessionProfile } from "@/lib/auth/session";
import { DISTRICT_VALUES } from "@/lib/checkout/districts";

export type ProfileState = { error?: string; ok?: boolean };

const clean = (v: FormDataEntryValue | null, max: number) => (typeof v === "string" ? v : "").replace(/[<>]/g, "").trim().slice(0, max);

export async function updateProfile(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
    const session = await getSessionProfile();
    if (!session) return { error: "session" };

    const fullName = clean(formData.get("fullName"), 80);
    const phone = clean(formData.get("phone"), 20);
    if (fullName.length < 2) return { error: "name" };
    if (phone && !/^[0-9+\-\s]+$/.test(phone)) return { error: "phone" };

    const supabase = await createClient();
    const { error } = await supabase.from("profiles").update({ full_name: fullName, phone: phone || null }).eq("id", session.userId);
    if (error) return { error: "failed" };
    return { ok: true };
}

const addressSchema = z.object({
    id: z.string().uuid().nullable(),
    label: z.string().max(40),
    recipient: z.string().min(2).max(80),
    phone: z.string().min(6).max(20).regex(/^[0-9+\-\s]+$/),
    district: z.string().refine((d) => DISTRICT_VALUES.has(d)),
    area: z.string().max(100),
    line: z.string().min(8).max(300),
});

export async function saveAddress(formData: FormData): Promise<void> {
    const session = await getSessionProfile();
    if (!session) redirect("/login?next=/account/addresses");

    const parsed = addressSchema.safeParse({
        id: clean(formData.get("id"), 40) || null,
        label: clean(formData.get("label"), 40),
        recipient: clean(formData.get("recipient"), 80),
        phone: clean(formData.get("phone"), 20),
        district: clean(formData.get("district"), 40),
        area: clean(formData.get("area"), 100),
        line: clean(formData.get("line"), 300),
    });
    if (!parsed.success) redirect("/account/addresses?error=1");
    const a = parsed.data;
    const makeDefault = formData.get("isDefault") === "on";

    const supabase = await createClient();
    if (makeDefault) await supabase.from("addresses").update({ is_default: false }).eq("user_id", session.userId);

    const row = {
        user_id: session.userId,
        label: a.label || null,
        recipient_name: a.recipient,
        phone: a.phone,
        district: a.district,
        area: a.area || null,
        address_line: a.line,
        is_default: makeDefault,
    };
    const { error } = a.id
        ? await supabase.from("addresses").update(row).eq("id", a.id).eq("user_id", session.userId)
        : await supabase.from("addresses").insert(row);
    if (error) redirect("/account/addresses?error=1");
    redirect("/account/addresses?saved=1");
}

export async function deleteAddress(formData: FormData): Promise<void> {
    const session = await getSessionProfile();
    if (!session) redirect("/login?next=/account/addresses");
    const id = z.string().uuid().safeParse(formData.get("id"));
    if (!id.success) return;

    const supabase = await createClient();
    await supabase.from("addresses").delete().eq("id", id.data).eq("user_id", session.userId);
    redirect("/account/addresses?saved=1");
}
