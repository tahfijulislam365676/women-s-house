import type { ReactNode } from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "Admin | Women's House",
    robots: { index: false, follow: false },
};

// Admin pages are private and always per-request; the instant-navigation check does not apply.
export const instant = false;

export default function AdminLayout({ children }: { children: ReactNode }) {
    return children;
}
