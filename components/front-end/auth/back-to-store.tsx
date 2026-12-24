"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useLocale } from "@/lib/i18n/locale-provider";

export default function BackToStore() {
    const { t } = useLocale();
    return (
        <Link href="/" className="flex items-center gap-1.5 text-sm font-semibold text-[#766039] transition hover:text-[#c2972b]">
            <ArrowLeft className="h-4 w-4" />
            {t.shop.home}
        </Link>
    );
}
