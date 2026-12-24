import { Suspense, type ReactNode } from "react";
import AdminShell from "@/components/admin/admin-shell";

export const instant = false;

export default function PortalLayout({ children }: { children: ReactNode }) {
    return (
        <Suspense fallback={<div className="p-10 text-[#766039]">লোড হচ্ছে...</div>}>
            <AdminShell>{children}</AdminShell>
        </Suspense>
    );
}
