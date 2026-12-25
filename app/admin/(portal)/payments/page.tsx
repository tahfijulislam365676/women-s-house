import GatewaySection from "@/components/admin/gateway-section";
import { requirePermission } from "@/lib/auth/session";
import type { RawSearchParams } from "@/lib/catalog/params";

export const instant = false;

export default async function PaymentsPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
    const session = await requirePermission("settings.manage");
    const sp = await searchParams;

    return (
        <div className="space-y-5">
            <h1 className="text-3xl font-bold">পেমেন্ট</h1>
            <p className="text-sm text-[#766039]">ক্যাশ অন ডেলিভারি সবসময় চালু থাকে।</p>
            <GatewaySection isOwner={session.isOwner} result={typeof sp.gw === "string" ? sp.gw : undefined} />
        </div>
    );
}
