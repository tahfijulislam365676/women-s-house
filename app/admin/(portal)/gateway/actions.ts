"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { encrypt, listGateways } from "@/lib/payments/gateway";
import { GATEWAYS, isGatewayId } from "@/lib/payments/gateway-types";

async function ownerOnly(form: FormData) {
    const session = await requireAdmin();
    if (!session.isOwner) redirect("/admin/denied");
    const id = String(form.get("provider"));
    if (!isGatewayId(id)) redirect("/admin/gateway?result=error");
    return id;
}

export async function saveGateway(form: FormData) {
    const id = await ownerOnly(form);
    const old = (await listGateways()).find((g) => g.id === id);
    const creds = Object.fromEntries(GATEWAYS[id].fields.map((f) => [f, String(form.get(f) ?? "").trim() || old?.creds[f] || ""]));

    let ok = Object.values(creds).every(Boolean);
    if (ok) {
        try {
            const { error } = await createAdminClient().from("payment_gateways").upsert({
                provider: id,
                label: String(form.get("label") ?? "").trim().slice(0, 40),
                credentials: encrypt(creds),
                sandbox: form.get("sandbox") === "on",
                enabled: form.get("enabled") === "on",
                updated_at: new Date().toISOString(),
            });
            ok = !error;
        } catch (error) {
            console.error(error);
            ok = false;
        }
    }
    redirect(`/admin/gateway?result=${ok ? "saved" : "error"}`);
}

export async function deleteGateway(form: FormData) {
    const id = await ownerOnly(form);
    const { error } = await createAdminClient().from("payment_gateways").delete().eq("provider", id);
    redirect(`/admin/gateway?result=${error ? "error" : "deleted"}`);
}
