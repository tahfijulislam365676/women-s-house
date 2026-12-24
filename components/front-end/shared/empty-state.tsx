"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ShoppingBag } from "lucide-react";

export default function EmptyState({
    title,
    text,
    actionHref,
    actionLabel,
    icon,
}: {
    title: string;
    text?: string;
    actionHref?: string;
    actionLabel?: string;
    icon?: ReactNode;
}) {
    return (
        <div className="mx-auto my-12 flex max-w-lg flex-col items-center rounded-2xl border border-[#d7ac3b]/25 bg-linear-to-br from-[#fffdf7] via-[#fffaf0] to-[#f8efd9] px-6 py-14 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_5px_25px_rgba(180,135,35,0.08)] backdrop-blur-xl">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-[#d7ac3b]/30 bg-white/70 text-[#c2972b]">
                {icon ?? <ShoppingBag className="h-6 w-6" />}
            </div>
            <h2 className="text-xl font-bold text-[#493b25]">{title}</h2>
            {text && <p className="mt-2 text-sm text-[#766039]">{text}</p>}
            {actionHref && actionLabel && (
                <Link
                    href={actionHref}
                    className="mt-6 rounded-full bg-linear-to-r from-[#c2972b] to-[#e6c66f] px-6 py-2.5 text-sm font-semibold text-white shadow-[0_3px_12px_rgba(180,135,35,0.18)] transition-all hover:shadow-[0_0_18px_rgba(215,172,59,0.35)] active:scale-95"
                >
                    {actionLabel}
                </Link>
            )}
        </div>
    );
}
