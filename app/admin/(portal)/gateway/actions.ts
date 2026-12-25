"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { encrypt, listGateways, settingKey } from "@/lib/payments/gateway";
import { GATEWAYS, isGatewayId } from "@/lib/payments/gateway-types";

async function ownerOnly(form: FormData) {
    const session = await requireAdmin();
    if (!session.isOwner) redirect("/admin/denied");
    const id = String(form.get("provider"));
    if (!isGatewayId(id)) redirect("/admin/payments?gw=error");
    return id;
}

export async function saveGateway(form: FormData) {
    const id = await ownerOnly(form);
    const old = (await listGateways()).find((g) => g.id === id);
    const creds = Object.fromEntries(GATEWAYS[id].fields.map((f) => [f, String(form.get(f) ?? "").trim() || old?.creds[f] || ""]));

    let ok = Object.values(creds).every(Boolean);
    if (ok) {
        try {
            const label = String(form.get("label") ?? "").trim().slice(0, 40) || GATEWAYS[id].label;
            const record = { id, label, creds, sandbox: form.get("sandbox") === "on", enabled: form.get("enabled") === "on" };
            const { error } = await createAdminClient()
                .from("site_settings")
                .upsert({ key: settingKey(id), value: { data: encrypt(record) }, is_public: false });
            ok = !error;
        } catch (error) {
            console.error(error);
            ok = false;
        }
    }
    redirect(`/admin/payments?gw=${ok ? "saved" : "error"}`);
}

export async function deleteGateway(form: FormData) {
    const id = await ownerOnly(form);
    const { error } = await createAdminClient().from("site_settings").delete().eq("key", settingKey(id));
    redirect(`/admin/payments?gw=${error ? "error" : "deleted"}`);
}
