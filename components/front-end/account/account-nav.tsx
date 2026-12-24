"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale } from "@/lib/i18n/locale-provider";

export default function AccountNav() {
    const { t } = useLocale();
    const pathname = usePathname();
    const items = [
        { href: "/account", label: t.profile.nav.orders },
        { href: "/account/profile", label: t.profile.nav.profile },
        { href: "/account/addresses", label: t.profile.nav.addresses },
        { href: "/account/wishlist", label: t.profile.nav.wishlist },
    ];

    return (
        <nav className="mb-6 flex gap-2 overflow-x-auto" aria-label="Account">
            {items.map((item) => {
                const active = pathname === item.href;
                return (
                    <Link
                        key={item.href}
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition ${active ? "border-transparent bg-linear-to-r from-[#c2972b] to-[#e6c66f] text-white" : "border-[#d7ac3b]/30 bg-white/60 text-[#766039] hover:border-[#d7ac3b]/70 hover:text-[#c2972b]"}`}
                    >
                        {item.label}
                    </Link>
                );
            })}
        </nav>
    );
}
