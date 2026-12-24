import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import logoImg from "@/public/images/logo-small.png";
import LanguageSwitcher from "@/components/layout/front-end/language-switcher";
import BackToStore from "@/components/front-end/auth/back-to-store";

/** Sign-in pages: no store header or footer, just the brand and a way back. */
export default function AuthLayout({ children }: { children: ReactNode }) {
    return (
        <div className="min-h-screen bg-linear-to-br from-[#fffaf0] via-white to-[#f8efd9]">
            <div className="mx-auto flex w-full max-w-md items-center justify-between px-4 pt-6">
                <BackToStore />
                <LanguageSwitcher />
            </div>
            <div className="mx-auto flex w-full max-w-md flex-col items-center px-4 pt-6">
                <Link href="/" aria-label="Women's House">
                    <Image src={logoImg} alt="Women's House" priority className="h-16 w-auto" />
                </Link>
            </div>
            <main>{children}</main>
        </div>
    );
}
