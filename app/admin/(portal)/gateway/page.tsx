import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/session";
import { listGateways, type Gateway } from "@/lib/payments/gateway";
import { GATEWAYS, type GatewayId } from "@/lib/payments/gateway-types";
import { deleteGateway, saveGateway } from "./actions";

const input = "w-full rounded-lg border border-[#e8dfc9] bg-white px-3 py-2";

function GatewayForm({ id, saved }: { id: GatewayId; saved?: Gateway }) {
    return (
        <details className="rounded-xl border border-[#e8dfc9] p-4">
            <summary className="cursor-pointer font-semibold">
                {saved ? `${saved.label} (${saved.enabled ? "চালু" : "বন্ধ"}${saved.sandbox ? ", টেস্ট" : ""})` : `+ ${GATEWAYS[id].label} যুক্ত করুন`}
            </summary>
            <form action={saveGateway} className="mt-3 space-y-3">
                <input type="hidden" name="provider" value={id} />
                <label className="block">চেকআউটে যে নাম দেখাবে<input name="label" defaultValue={saved?.label ?? GATEWAYS[id].label} className={input} /></label>
                {GATEWAYS[id].fields.map((f) => (
                    <label key={f} className="block">
                        {f}
                        <input name={f} type="password" autoComplete="new-password" placeholder={saved ? "ফাঁকা রাখলে আগেরটি থাকবে" : ""} className={input} />
                    </label>
                ))}
                <label className="flex gap-2"><input type="checkbox" name="sandbox" defaultChecked={saved?.sandbox ?? true} /> টেস্ট মোড</label>
                <label className="flex gap-2"><input type="checkbox" name="enabled" defaultChecked={saved?.enabled ?? false} /> চেকআউটে চালু</label>
                <button className="rounded-lg bg-[#c2972b] px-5 py-2 font-semibold text-white">সংরক্ষণ</button>
            </form>
            {saved && (
                <form action={deleteGateway} className="mt-3 flex items-center gap-3 text-red-700">
                    <input type="hidden" name="provider" value={id} />
                    <label className="flex gap-2"><input type="checkbox" required /> নিশ্চিত</label>
                    <button className="underline">মুছে ফেলুন</button>
                </form>
            )}
        </details>
    );
}

export default async function GatewayPage({ searchParams }: { searchParams: Promise<{ result?: string }> }) {
    const session = await requireAdmin();
    if (!session.isOwner) redirect("/admin/denied");
    const saved = await listGateways();
    const { result } = await searchParams;

    return (
        <div className="max-w-lg space-y-3">
            <h1 className="text-2xl font-bold">পেমেন্ট গেটওয়ে</h1>
            {result && <p role="status">{result === "error" ? "কাজটি হয়নি। তথ্য, এনক্রিপশন কী আর মাইগ্রেশন যাচাই করুন।" : "সম্পন্ন হয়েছে।"}</p>}
            {(Object.keys(GATEWAYS) as GatewayId[]).map((id) => (
                <GatewayForm key={id} id={id} saved={saved.find((g) => g.id === id)} />
            ))}
        </div>
    );
}
