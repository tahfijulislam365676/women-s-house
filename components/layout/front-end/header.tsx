"use client";

import { useState } from "react";
import Link from "next/link";
import {
    Search,
    ShoppingBag,
    Menu,
    X,
    ChevronDown,
    Truck,
} from "lucide-react";
import { FaRegUserCircle } from "react-icons/fa";
import logoImg from "@/public/images/logo-small.png";
import { menuLabel, useLocale } from "@/lib/i18n/locale-provider";
import { useCart } from "@/lib/cart/cart-store";
import LanguageSwitcher from "@/components/layout/front-end/language-switcher";

const menuItems = [
    {
        name: "Home",
        href: "/",
    },
    {
        name: "New Arrivals",
        href: "/new-arrivals",
    },
    {
        name: "Clothing",
        href: "/shop/clothing",
        children: [
            { name: "All Clothing", href: "/shop/clothing" },
            { name: "Dresses", href: "/shop/dresses" },
            { name: "Three Piece", href: "/shop/three-piece" },
            { name: "Sarees", href: "/shop/sarees" },
            { name: "Tops & Tunics", href: "/shop/tops" },
            { name: "Pants & Trousers", href: "/shop/pants" },
        ],
    },
    {
        name: "Shoes",
        href: "/shop/shoes",
        children: [
            { name: "All Shoes", href: "/shop/shoes" },
            { name: "Heels", href: "/shop/heels" },
            { name: "Flats", href: "/shop/flats" },
            { name: "Sandals", href: "/shop/sandals" },
        ],
    },
    {
        name: "Bags",
        href: "/shop/bags",
        children: [
            { name: "All Bags", href: "/shop/bags" },
            { name: "Handbags", href: "/shop/handbags" },
            { name: "Shoulder Bags", href: "/shop/shoulder-bags" },
            { name: "Clutches", href: "/shop/clutches" },
        ],
    },
    {
        name: "Burqa & Hijab",
        href: "/shop/burqa",
        children: [
            { name: "All Burqa", href: "/shop/burqa" },
            { name: "Abaya", href: "/shop/abaya" },
            { name: "Hijab", href: "/shop/hijab" },
            { name: "Niqab", href: "/shop/niqab" },
        ],
    },
    {
        name: "Cosmetics",
        href: "/shop/cosmetics",
        children: [
            { name: "All Cosmetics", href: "/shop/cosmetics" },
            { name: "Skincare", href: "/shop/skincare" },
            { name: "Makeup", href: "/shop/makeup" },
            { name: "Beauty Accessories", href: "/shop/beauty-accessories" },
        ],
    },
    {
        name: "Sale",
        href: "/sale",
    },
];

export default function Header({ logoUrl = "" }: { logoUrl?: string }) {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
    const { t } = useLocale();
    const { count } = useCart();
    // Desktop dropdown stays hidden after a click until the pointer or focus comes back.
    const [closedMenu, setClosedMenu] = useState<string | null>(null);

    return (
        <header className="sticky top-0 z-50 isolate w-full border-b border-[#d7ac3b]/30 bg-[#fffaf0]/90 shadow-[0_8px_30px_rgba(180,135,35,0.08)] backdrop-blur-2xl">

            {/* Golden Glass Background */}
            <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
                <div
                    className="absolute inset-0 opacity-[0.12]"
                    style={{
                        backgroundImage: `
                            linear-gradient(rgba(215,172,59,0.3) 1px, transparent 1px),
                            linear-gradient(90deg, rgba(215,172,59,0.3) 1px, transparent 1px)
                        `,
                        backgroundSize: "55px 55px",
                    }}
                />

                <div className="absolute -left-24 -top-32 h-64 w-64 rounded-full bg-[#f5d98b]/40 blur-[90px]" />
                <div className="absolute -right-24 -top-32 h-64 w-64 rounded-full bg-[#e8c46b]/30 blur-[90px]" />
            </div>

            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

                {/* Main Header */}
                <div className="flex h-16 items-center justify-between gap-4 sm:h-18">

                    {/* Logo & Brand */}
                    <Link
                        href="/"
                        className="group flex shrink-0 items-center gap-2.5 outline-none focus-visible:ring-2 focus-visible:ring-[#d7ac3b]"
                    >
                        <div className="h-10 w-10 overflow-hidden rounded-full bg-white p-0.5 ring-1 ring-[#d7ac3b]/50 transition-all duration-300 group-hover:scale-105 group-hover:ring-[#d7ac3b] group-hover:shadow-[0_0_20px_rgba(215,172,59,0.3)] sm:h-11 sm:w-11">
                            <img
                                src={logoUrl || logoImg.src}
                                alt="Women's House Logo"
                                className="h-full w-full object-contain"
                            />
                        </div>

                        <span className="font-black-ops-one text-lg tracking-wide text-[#c2972b] transition-all duration-300 group-hover:drop-shadow-[0_0_8px_rgba(215,172,59,0.35)] sm:text-xl">
                            Women&apos;s house
                        </span>
                    </Link>

                    {/* Desktop Search */}
                    <div className="mx-4 hidden max-w-lg flex-1 md:block">
                        <form
                            action="/search"
                            method="GET"
                            className="group flex items-center rounded-2xl border border-[#d7ac3b]/20 bg-white/50 px-3.5 py-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.8),0_4px_15px_rgba(180,135,35,0.04)] backdrop-blur-xl transition-all duration-300 hover:border-[#d7ac3b]/50 hover:bg-white/70 focus-within:border-[#d7ac3b] focus-within:shadow-[0_0_20px_rgba(215,172,59,0.15)]"
                        >
                            <Search className="mr-2.5 h-4 w-4 shrink-0 text-[#b69a5c] transition-colors group-focus-within:text-[#c2972b]" />

                            <input
                                type="search"
                                name="q"
                                placeholder={t.header.searchPlaceholder}
                                className="w-full bg-transparent text-sm text-[#493a20] outline-none placeholder:text-[#a99a7b]"
                            />

                            <button
                                type="submit"
                                className="ml-2 shrink-0 cursor-pointer rounded-xl bg-linear-to-r from-[#d7ac3b] to-[#edcf7c] px-3.5 py-1.5 text-xs font-semibold text-white shadow-[0_3px_10px_rgba(180,135,35,0.18)] transition-all duration-300 hover:shadow-[0_0_18px_rgba(215,172,59,0.35)] active:scale-95"
                            >
                                {t.header.searchButton}
                            </button>
                        </form>
                    </div>

                    {/* Account & Cart */}
                    <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">

                        <Link
                            href="/account"
                            aria-label={t.header.accountAria}
                            className="flex items-center gap-1.5 rounded-xl border border-transparent p-2 text-[#766039] transition-all duration-300 hover:border-[#d7ac3b]/20 hover:bg-white/60 hover:text-[#c2972b] hover:shadow-[0_4px_15px_rgba(180,135,35,0.08)] sm:px-3 sm:py-2"
                        >
                            <FaRegUserCircle className="h-5 w-5" />

                            <span className="hidden text-xs font-medium lg:inline">
                                {t.header.account}
                            </span>
                        </Link>

                        <Link
                            href="/cart"
                            aria-label={t.header.cartAria}
                            className="relative flex items-center gap-1.5 rounded-xl border border-transparent p-2 text-[#766039] transition-all duration-300 hover:border-[#d7ac3b]/20 hover:bg-white/60 hover:text-[#c2972b] hover:shadow-[0_4px_15px_rgba(180,135,35,0.08)] sm:px-3 sm:py-2"
                        >
                            <ShoppingBag className="h-5 w-5" />

                            <span className="hidden text-xs font-medium lg:inline">
                                {t.header.cart}
                            </span>

                            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-linear-to-r from-[#c2972b] to-[#e6c66f] px-1 text-[11px] font-bold text-white shadow-[0_0_10px_rgba(215,172,59,0.25)]">
                                {count}
                            </span>
                        </Link>
                    </div>
                </div>

                {/* Mobile Search */}
                <div className="py-2 md:hidden">
                    <form
                        action="/search"
                        method="GET"
                        className="group flex items-center rounded-xl border border-[#d7ac3b]/20 bg-white/50 px-3 py-1.5 backdrop-blur-xl transition-all duration-300 focus-within:border-[#d7ac3b] focus-within:bg-white/80 focus-within:shadow-[0_0_15px_rgba(215,172,59,0.12)]"
                    >
                        <Search className="mr-2 h-4 w-4 shrink-0 text-[#b69a5c]" />

                        <input
                            type="search"
                            name="q"
                            placeholder={t.header.searchPlaceholderMobile}
                            className="w-full bg-transparent text-sm text-[#493a20] outline-none placeholder:text-[#a99a7b]"
                        />
                    </form>
                </div>

                {/* Desktop Navigation */}
                <nav>
                    <div className="hidden h-12 grid-cols-[1fr_auto_1fr] items-center gap-4 lg:grid">

                        {/* Language Switcher */}
                        <div className="flex items-center justify-self-start">
                            <LanguageSwitcher />
                        </div>

                        <div className="flex h-full items-center gap-6 xl:gap-9">

                        {menuItems.map((item) => (
                            <div
                                key={item.name}
                                className="group relative flex h-full items-center"
                                onClick={() => {
                                    (document.activeElement as HTMLElement | null)?.blur();
                                    setClosedMenu(item.name);
                                }}
                                onMouseEnter={() => setClosedMenu(null)}
                                onMouseLeave={() => setClosedMenu(null)}
                                onFocus={() => setClosedMenu(null)}
                            >
                                <Link
                                    href={item.href}
                                    className="relative flex h-full items-center gap-1.5 text-[13px] font-semibold tracking-[0.01em] text-[#574a32] transition-colors duration-200 hover:text-[#a98225] after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-0 after:bg-[#c49b38] after:transition-all after:duration-300 group-hover:after:w-full"
                                >
                                    {menuLabel(t, item.name)}

                                    {item.children && (
                                        <ChevronDown className="h-3.5 w-3.5 text-[#9b8555] transition-transform duration-200 group-hover:rotate-180" />
                                    )}
                                </Link>

                                {/* Desktop Dropdown */}
                                {item.children && (
                                    <div className={`${closedMenu === item.name ? "hidden " : ""}invisible absolute left-0 top-full z-60 w-60 translate-y-2 rounded-b-xl border border-[#e8dfc9] border-t-2 border-t-[#c49b38] bg-[#fffaf0]/95 p-2 opacity-0 shadow-[0_14px_35px_rgba(70,55,25,0.12)] backdrop-blur-2xl transition-all duration-200 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100`}>

                                        <Link
                                            href={item.href}
                                            className="mb-1 block rounded-lg bg-[#f4ebd5] px-4 py-3 text-xs font-bold uppercase tracking-wider text-[#a98225] transition-colors hover:bg-[#eee0bd]"
                                        >
                                            {t.header.viewAllOf(menuLabel(t, item.name))}
                                        </Link>

                                        {item.children.map((child) => (
                                            <Link
                                                key={child.name}
                                                href={child.href}
                                                className="block rounded-lg px-4 py-2.5 text-[13px] text-[#6f6044] transition-all hover:bg-[#f4ebd5] hover:pl-5 hover:text-[#a98225]"
                                            >
                                                {menuLabel(t, child.name)}
                                            </Link>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ))}

                        </div>

                        {/* Track Order */}
                        <div className="flex items-center justify-self-end">
                            <Link
                                href="/track-order"
                                className="group/track flex items-center gap-2 rounded-full border border-[#d7ac3b]/30 bg-linear-to-r from-[#c2972b] to-[#e6c66f] px-4 py-1.5 text-xs font-semibold text-white shadow-[0_3px_12px_rgba(180,135,35,0.18)] transition-all duration-300 hover:from-[#b58b2b] hover:to-[#d7ac3b] hover:shadow-[0_0_18px_rgba(215,172,59,0.35)] active:scale-95"
                            >
                                <Truck className="h-4 w-4 transition-transform duration-300 group-hover/track:translate-x-0.5" />
                                {t.header.trackOrder}
                            </Link>
                        </div>
                    </div>

                    {/* Mobile Navigation Header */}
                    <div className="flex h-12 items-center justify-between lg:hidden">

                        <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#8b7441]">
                            {t.header.shopByCategory}
                        </span>

                        <div className="flex items-center gap-2">
                        <LanguageSwitcher />

                        <button
                            type="button"
                            onClick={() => {
                                setIsMobileMenuOpen(!isMobileMenuOpen);
                                setActiveDropdown(null);
                            }}
                            aria-label={isMobileMenuOpen ? t.header.closeMenu : t.header.openMenu}
                            aria-expanded={isMobileMenuOpen}
                            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#d7ac3b]/20 bg-white/50 text-[#9e7b2c] transition-all hover:border-[#c49b38] hover:bg-white/80"
                        >
                            {isMobileMenuOpen ? (
                                <X className="h-4.5 w-4.5" />
                            ) : (
                                <Menu className="h-4.5 w-4.5" />
                            )}
                        </button>
                        </div>
                    </div>

                    {/* Mobile Categories */}
                    {isMobileMenuOpen && (
                        <div className="animate-in fade-in slide-in-from-top-4 duration-300 py-3 lg:hidden">
                            <div className="space-y-1">

                                {menuItems.map((item) => (
                                    <div key={item.name}>

                                        <div className="flex items-center justify-between rounded-lg px-3 py-2.5 transition-colors hover:bg-white/50">

                                            <Link
                                                href={item.href}
                                                onClick={() => setIsMobileMenuOpen(false)}
                                                className="flex-1 text-[13px] font-semibold text-[#574a32] hover:text-[#a98225]"
                                            >
                                                {menuLabel(t, item.name)}
                                            </Link>

                                            {item.children && (
                                                <button
                                                    type="button"
                                                    aria-label={t.header.expand(menuLabel(t, item.name))}
                                                    aria-expanded={activeDropdown === item.name}
                                                    onClick={() =>
                                                        setActiveDropdown(
                                                            activeDropdown === item.name
                                                                ? null
                                                                : item.name
                                                        )
                                                    }
                                                    className="rounded-md p-1.5 text-[#a98225] hover:bg-[#eee0bd]"
                                                >
                                                    <ChevronDown
                                                        className={`h-4 w-4 transition-transform duration-200 ${activeDropdown === item.name
                                                            ? "rotate-180"
                                                            : ""
                                                            }`}
                                                    />
                                                </button>
                                            )}
                                        </div>

                                        {item.children &&
                                            activeDropdown === item.name && (
                                                <div className="ml-4 border-l border-[#d7ac3b]/40 py-1 pl-3">

                                                    {item.children.map((child) => (
                                                        <Link
                                                            key={child.name}
                                                            href={child.href}
                                                            onClick={() => setIsMobileMenuOpen(false)}
                                                            className="block rounded-md px-3 py-2 text-xs text-[#827354] transition-colors hover:bg-white/50 hover:text-[#a98225]"
                                                        >
                                                            {menuLabel(t, child.name)}
                                                        </Link>
                                                    ))}

                                                </div>
                                            )}
                                    </div>
                                ))}

                                <Link
                                    href="/track-order"
                                    onClick={() => setIsMobileMenuOpen(false)}
                                    className="mt-2 flex items-center justify-center gap-2 rounded-lg bg-linear-to-r from-[#c2972b] to-[#e6c66f] px-3 py-2.5 text-[13px] font-semibold text-white shadow-[0_3px_12px_rgba(180,135,35,0.18)] transition-all hover:shadow-[0_0_18px_rgba(215,172,59,0.35)] active:scale-95"
                                >
                                    <Truck className="h-4 w-4" />
                                    {t.header.trackOrder}
                                </Link>
                            </div>
                        </div>
                    )}
                </nav>
            </div>

            {/* Golden Bottom Accent */}
            <div className="pointer-events-none absolute bottom-0 left-[12%] h-px w-20 bg-linear-to-r from-transparent via-[#d7ac3b] to-transparent" />
            <div className="pointer-events-none absolute bottom-0 right-[12%] h-px w-20 bg-linear-to-r from-transparent via-[#d7ac3b] to-transparent" />

        </header>
    );
}
