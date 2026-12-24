import AccountForm from "@/components/admin/account-forms";

export const instant = false;

export default function AdminSetupPage() {
    return (
        <main className="min-h-screen bg-[#fffaf0] px-4 py-12 text-[#493b25]">
            <div className="mx-auto max-w-md space-y-3">
                <h1 className="text-2xl font-bold">প্রথম সুপার অ্যাডমিন</h1>
                <p className="text-sm text-[#766039]">শুধু একবার কাজ করে, যখন কোনো অ্যাডমিন নেই।</p>
                <AccountForm kind="setup" />
            </div>
        </main>
    );
}
