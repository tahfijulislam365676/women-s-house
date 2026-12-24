import Link from "next/link";
import { requireAdmin } from "@/lib/auth/session";

export const instant = false;

export default async function DeniedPage() {
    await requireAdmin();
    return (
        <div role="alert" className="max-w-md space-y-3 rounded-2xl border border-red-200 bg-red-50 p-6">
            <h1 className="text-2xl font-bold text-red-800">অনুমতি নেই</h1>
            <p className="text-sm text-red-800">আপনার Role-এ এই কাজের অনুমতি নেই। সুপার অ্যাডমিনের সাথে যোগাযোগ করুন।</p>
            <Link href="/admin/profile" className="text-sm font-semibold underline">আমার প্রোফাইল</Link>
        </div>
    );
}
