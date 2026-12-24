import AccountForm from "@/components/admin/account-forms";
import { requireAdmin } from "@/lib/auth/session";

export const instant = false;

export default async function AdminProfilePage() {
    const me = await requireAdmin();
    return (
        <div className="space-y-4">
            <h1 className="text-3xl font-bold">আমার প্রোফাইল</h1>
            <p className="text-sm">{me.fullName} · {me.email} · {me.isOwner ? "সুপার অ্যাডমিন" : "অ্যাডমিন"}</p>
            <AccountForm kind="password" />
        </div>
    );
}
