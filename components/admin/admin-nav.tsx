"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { Boxes, ExternalLink, LayoutDashboard, LayoutTemplate, Mail, Package, Settings, ShoppingBag, Star, Tags, Ticket, Truck, Users, ShieldCheck, UserCircle, History, Wallet } from "lucide-react";

const links = [
    { href: "/admin", need: "dashboard.view", label: "ড্যাশবোর্ড", icon: LayoutDashboard, exact: true },
    { href: "/admin/orders", need: "orders.view", label: "অর্ডার", icon: ShoppingBag, exact: false },
    { href: "/admin/products", need: "products.view", label: "পণ্য", icon: Package, exact: false },
    { href: "/admin/categories", need: "categories.manage", label: "ক্যাটাগরি", icon: Tags, exact: false },
    { href: "/admin/inventory", need: "inventory.view", label: "ইনভেন্টরি", icon: Boxes, exact: false },
    { href: "/admin/customers", need: "customers.view", label: "কাস্টমার", icon: Users, exact: false },
    { href: "/admin/reviews", need: "reviews.view", label: "রিভিউ", icon: Star, exact: false },
    { href: "/admin/coupons", need: "coupons.manage", label: "কুপন", icon: Ticket, exact: false },
    { href: "/admin/delivery", need: "delivery.manage", label: "ডেলিভারি", icon: Truck, exact: false },
    { href: "/admin/homepage", need: "homepage.manage", label: "হোমপেজ", icon: LayoutTemplate, exact: false },
    { href: "/admin/newsletter", need: "newsletter.manage", label: "নিউজলেটার", icon: Mail, exact: false },
    { href: "/admin/settings", need: "settings.manage", label: "সেটিংস", icon: Settings, exact: false },
];

// Shows at once that a click was received, while the next page loads.
function Pending() {
    const { pending } = useLinkStatus();
    return pending ? <span aria-hidden className="ml-auto h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" /> : null;
}

export default function AdminNav({ isOwner, permissions }: { isOwner: boolean; permissions: string[] }) {
    const pathname = usePathname();
    const may = (need: string) => isOwner || permissions.includes(need);

    return (
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:pb-6" aria-label="Admin">
            {[
                ...links.filter((l) => may(l.need)),
                ...(may("settings.manage") ? [{ href: "/admin/payments", label: "পেমেন্ট", icon: Wallet, exact: false }] : []),
                ...(may("admins.view") ? [{ href: "/admin/admins", label: "অ্যাডমিন", icon: ShieldCheck, exact: false }] : []),
                ...(may("audit_logs.view") ? [{ href: "/admin/activity", label: "কার্যকলাপ", icon: History, exact: false }] : []),
                { href: "/admin/profile", label: "আমার প্রোফাইল", icon: UserCircle, exact: false },
            ].map(({ href, label, icon: Icon, exact }) => {
                const active = exact ? pathname === href : pathname.startsWith(href);
                return (
                    <Link
                        key={href}
                        href={href}
                        aria-current={active ? "page" : undefined}
                        className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                            active
                                ? "bg-linear-to-r from-[#c2972b] to-[#e6c66f] text-white shadow-[0_3px_12px_rgba(180,135,35,0.18)]"
                                : "text-[#766039] hover:bg-white/80 hover:text-[#c2972b]"
                        }`}
                    >
                        <Icon className="h-4 w-4" />
                        {label}<Pending />
                    </Link>
                );
            })}
            <Link
                href="/"
                target="_blank"
                className="flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-[#766039] transition hover:bg-white/80 hover:text-[#c2972b]"
            >
                <ExternalLink className="h-4 w-4" />
                ওয়েবসাইট দেখুন
            </Link>
        </nav>
    );
}
