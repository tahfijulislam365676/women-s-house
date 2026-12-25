import ConfirmButton from "@/components/admin/confirm-button";
import { deleteGateway, saveGateway } from "@/app/admin/(portal)/gateway/actions";
import { listGateways, type Gateway } from "@/lib/payments/gateway";
import { GATEWAYS, type GatewayId } from "@/lib/payments/gateway-types";

const input = "mt-1 block w-full rounded-xl border border-[#d7ac3b]/30 bg-white px-3 py-2 text-sm";

const FIELD: Record<string, string> = {
    store_id: "Store ID",
    store_passwd: "Store Password (API Secret)",
    signature_key: "Signature Key",
    appKey: "App Key",
    appSecret: "App Secret",
    username: "API Username",
    password: "API Password",
};
const ABOUT: Record<GatewayId, string> = {
    sslcommerz: "কার্ড ও মোবাইল ব্যাংকিং। তথ্য পাবেন SSLCommerz মার্চেন্ট অ্যাকাউন্ট থেকে।",
    aamarpay: "তথ্য পাবেন aamarPay মার্চেন্ট অ্যাকাউন্ট থেকে।",
    bkash: "সরাসরি বিকাশ পেমেন্ট। বিকাশ মার্চেন্ট গেটওয়ের তথ্য লাগবে।",
};

function Card({ id, saved }: { id: GatewayId; saved?: Gateway }) {
    const status = !saved ? "যুক্ত নেই" : !saved.enabled ? "বন্ধ" : saved.sandbox ? "টেস্ট মোডে চালু" : "লাইভ";
    return (
        <article className="rounded-2xl border border-[#d7ac3b]/25 bg-white/60 p-5 text-sm transition-shadow hover:shadow-lg">
            <header className="flex items-center justify-between gap-2">
                <h3 className="text-lg font-bold">{saved?.label ?? GATEWAYS[id].label}</h3>
                <span className="rounded-full bg-[#d7ac3b]/15 px-3 py-1 text-xs font-semibold">{status}</span>
            </header>
            <p className="mt-1 text-[#766039]">{ABOUT[id]}</p>
            <form action={saveGateway} className="mt-3 grid gap-3">
                <input type="hidden" name="provider" value={id} />
                <label>কাস্টমার যে নাম দেখবে<input name="label" defaultValue={saved?.label ?? GATEWAYS[id].label} className={input} /></label>
                {GATEWAYS[id].fields.map((f) => (
                    <label key={f}>
                        {FIELD[f]}
                        <input name={f} type="password" autoComplete="new-password" required={!saved} placeholder={saved ? "সংরক্ষিত আছে, বদলাতে চাইলে লিখুন" : ""} className={input} />
                    </label>
                ))}
                <label className="flex gap-2"><input type="checkbox" name="sandbox" defaultChecked={saved?.sandbox ?? true} /> টেস্ট মোড</label>
                <label className="flex gap-2"><input type="checkbox" name="enabled" defaultChecked={saved?.enabled ?? false} /> চেকআউটে চালু</label>
                <button className="rounded-lg bg-[#c2972b] px-5 py-2 font-semibold text-white">{saved ? "পরিবর্তন সংরক্ষণ" : "যুক্ত করুন"}</button>
            </form>
            {saved && (
                <form action={deleteGateway} className="mt-2">
                    <input type="hidden" name="provider" value={id} />
                    <ConfirmButton message="এই গেটওয়ে ও এর তথ্য মুছবেন?" name="remove" value="1" className="text-red-700 underline">মুছে ফেলুন</ConfirmButton>
                </form>
            )}
        </article>
    );
}

export default async function GatewaySection({ isOwner, result }: { isOwner: boolean; result?: string }) {
    if (!isOwner) return <p className="rounded-xl bg-amber-50 p-4 text-sm">অনলাইন পেমেন্ট গেটওয়ে শুধু মূল সুপার অ্যাডমিন (owner) যুক্ত করতে পারেন।</p>;
    const saved = await listGateways();

    return (
        <section className="space-y-3">
            <h2 className="text-xl font-bold">অনলাইন পেমেন্ট গেটওয়ে</h2>
            {result && <p role="status" className="text-sm font-semibold">{result === "error" ? "সংরক্ষণ হয়নি। সব তথ্য দিয়ে আবার চেষ্টা করুন।" : "সম্পন্ন হয়েছে।"}</p>}
            <div className="grid items-start gap-4 xl:grid-cols-3">
                {(Object.keys(GATEWAYS) as GatewayId[]).map((id) => <Card key={id} id={id} saved={saved.find((g) => g.id === id)} />)}
            </div>
        </section>
    );
}
