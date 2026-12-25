import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { GATEWAYS, isGatewayId, type GatewayId } from "./gateway-types";

export type Gateway = { id: GatewayId; label: string; enabled: boolean; sandbox: boolean; creds: Record<string, string> };

// Nothing to set up by hand: the server's own secret Supabase key is used to derive the encryption key.
function key() {
    const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!secret) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set");
    return createHash("sha256").update(`payment-gateway:${secret}`).digest();
}

export function encrypt(value: unknown) {
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", key(), iv);
    const data = Buffer.concat([cipher.update(JSON.stringify(value), "utf8"), cipher.final()]);
    return [iv, cipher.getAuthTag(), data].map((b) => b.toString("base64")).join(".");
}

function decrypt(value: string) {
    const [iv, tag, body] = value.split(".").map((p) => Buffer.from(p, "base64"));
    const decipher = createDecipheriv("aes-256-gcm", key(), iv);
    decipher.setAuthTag(tag);
    return JSON.parse(Buffer.concat([decipher.update(body), decipher.final()]).toString("utf8"));
}

export const settingKey = (id: GatewayId) => `gateway_${id}`;

/**
 * Kept as private rows of the existing site_settings table, so no migration is needed.
 * The whole record is encrypted, so it cannot be read or altered from the database side.
 * Unreadable or missing settings give an empty list, so the shop keeps working with COD.
 */
export async function listGateways(): Promise<Gateway[]> {
    try {
        const ids = Object.keys(GATEWAYS) as GatewayId[];
        const { data } = await createAdminClient().from("site_settings").select("key, value").in("key", ids.map(settingKey));
        return (data ?? []).flatMap((row) => {
            try {
                const saved = decrypt((row.value as { data: string }).data) as Gateway;
                return isGatewayId(saved.id) && row.key === settingKey(saved.id) ? [saved] : [];
            } catch (error) {
                console.error("gateway settings unreadable", row.key, error);
                return [];
            }
        });
    } catch (error) {
        console.error(error);
        return [];
    }
}

async function call(url: string, init?: RequestInit): Promise<Record<string, string>> {
    const res = await fetch(url, { ...init, signal: AbortSignal.timeout(30_000), cache: "no-store" });
    return res.json();
}
const json = (body: unknown, headers: Record<string, string> = {}): RequestInit => ({
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json", ...headers },
    body: JSON.stringify(body),
});

async function bkash(g: Gateway, path: string, body: unknown) {
    const base = `https://tokenized.${g.sandbox ? "sandbox" : "pay"}.bka.sh/v1.2.0-beta/tokenized/checkout`;
    const { username, password, appKey, appSecret } = g.creds;
    const token = await call(`${base}/token/grant`, json({ app_key: appKey, app_secret: appSecret }, { username, password }));
    if (!token.id_token) throw new Error(`bKash token failed: ${token.statusMessage}`);
    return call(`${base}/${path}`, json(body, { Authorization: token.id_token, "X-App-Key": appKey }));
}

const sslHost = (g: Gateway) => `https://${g.sandbox ? "sandbox" : "securepay"}.sslcommerz.com`;
const aamarHost = (g: Gateway) => `https://${g.sandbox ? "sandbox" : "secure"}.aamarpay.com`;

export type Order = { number: string; amount: number; name: string; phone: string; email: string; address: string; city: string };

/** Starts a payment. Returns the company's payment page and the reference to remember. */
export async function startPayment(g: Gateway, order: Order, site: string): Promise<{ url: string; reference: string }> {
    const back = `${site}/api/payments/${g.id}/callback`;
    const amount = order.amount.toFixed(2);
    const email = order.email || "customer@womenshouse.shop";

    if (g.id === "bkash") {
        const r = await bkash(g, "create", { mode: "0011", payerReference: order.phone, callbackURL: back, amount, currency: "BDT", intent: "sale", merchantInvoiceNumber: order.number });
        if (!r.bkashURL) throw new Error(r.statusMessage);
        return { url: r.bkashURL, reference: r.paymentID };
    }
    const common = { store_id: g.creds.store_id, tran_id: order.number, currency: "BDT", success_url: back, fail_url: back, cancel_url: back, cus_name: order.name, cus_email: email, cus_phone: order.phone };
    if (g.id === "sslcommerz") {
        const r = await call(`${sslHost(g)}/gwprocess/v4/api.php`, {
            method: "POST",
            body: new URLSearchParams({ ...common, store_passwd: g.creds.store_passwd, total_amount: amount, ipn_url: back, cus_add1: order.address, cus_city: order.city, cus_country: "Bangladesh", shipping_method: "NO", product_name: order.number, product_category: "fashion", product_profile: "general" }),
        });
        if (!r.GatewayPageURL) throw new Error(r.failedreason);
        return { url: r.GatewayPageURL, reference: order.number };
    }
    const r = await call(`${aamarHost(g)}/jsonpost.php`, json({ ...common, signature_key: g.creds.signature_key, amount, desc: order.number, type: "json" }));
    if (!r.payment_url) throw new Error("aamarPay did not return a payment page");
    return { url: r.payment_url, reference: order.number };
}

/** Asks the company itself whether the money arrived. null = not paid. */
export async function confirmPayment(g: Gateway, reference: string, orderNumber: string, sent: Record<string, string>) {
    if (g.id === "bkash") {
        let r = sent.status === "success" ? await bkash(g, "execute", { paymentID: reference }).catch(() => null) : null;
        if (r?.transactionStatus !== "Completed") r = await bkash(g, "payment/status", { paymentID: reference });
        return r.transactionStatus === "Completed" && r.merchantInvoiceNumber === orderNumber ? { transactionId: r.trxID, amount: Number(r.amount), raw: r } : null;
    }
    if (g.id === "sslcommerz") {
        if (!sent.val_id) return null;
        const query = new URLSearchParams({ val_id: sent.val_id, store_id: g.creds.store_id, store_passwd: g.creds.store_passwd, format: "json" });
        const r = await call(`${sslHost(g)}/validator/api/validationserverAPI.php?${query}`);
        const ok = (r.status === "VALID" || r.status === "VALIDATED") && r.tran_id === orderNumber && r.currency_type === "BDT";
        return ok ? { transactionId: r.val_id, amount: Number(r.currency_amount), raw: r } : null;
    }
    const query = new URLSearchParams({ request_id: orderNumber, store_id: g.creds.store_id, signature_key: g.creds.signature_key, type: "json" });
    const r = await call(`${aamarHost(g)}/api/v1/trxcheck/request.php?${query}`);
    return r.pay_status === "Successful" && r.mer_txnid === orderNumber ? { transactionId: r.pg_txnid, amount: Number(r.amount), raw: r } : null;
}
