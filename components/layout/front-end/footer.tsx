"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";

import {
    Mail,
    MapPin,
    Phone,
    Heart,
} from "lucide-react";

import { FaFacebookF, FaInstagram, FaTiktok, FaYoutube } from "react-icons/fa";

import logoImg from "@/public/images/logo-small.png";
import { useLocale } from "@/lib/i18n/locale-provider";
import { pick } from "@/lib/catalog/types";
import type { PublicSettings } from "@/lib/settings/queries";

export default function Footer({ settings }: { settings: PublicSettings }) {
    const { t, locale } = useLocale();
    const email = settings.contactEmail || "officialwomenshouse@gmail.com";
    const phone = settings.contactPhone || "01766724326";
    const address = pick(settings.address, locale);
    const socials = [
        { href: settings.social.facebook, label: "Facebook", Icon: FaFacebookF },
        { href: settings.social.instagram, label: "Instagram", Icon: FaInstagram },
        { href: settings.social.youtube, label: "YouTube", Icon: FaYoutube },
        { href: settings.social.tiktok, label: "TikTok", Icon: FaTiktok },
    ].filter((item) => item.href);

    return (
        <footer className="relative overflow-hidden border-t border-[#d7ac3b]/30 bg-[#fffaf0] text-[#493b25]">

            {/* Background Effects */}
            <div className="absolute inset-0 pointer-events-none opacity-[0.15]">
                <div
                    className="absolute inset-0"
                    style={{
                        backgroundImage:
                            "linear-gradient(rgba(215,172,59,0.15) 1px, transparent 1px), linear-gradient(90deg, rgba(215,172,59,0.15) 1px, transparent 1px)",
                        backgroundSize: "35px 35px",
                    }}
                />
            </div>

            <div className="absolute -top-32 -left-32 h-80 w-80 rounded-full bg-[#e9c878]/20 blur-[100px] pointer-events-none" />

            <div className="absolute -bottom-32 -right-32 h-80 w-80 rounded-full bg-[#d7ac3b]/15 blur-[100px] pointer-events-none" />

            <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

                {/* Main Footer */}
                <div className="grid grid-cols-1 gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4 lg:gap-12">

                    {/* Brand Information */}
                    <div>
                        <Link
                            href="/"
                            className="mb-5 inline-flex items-center gap-3"
                        >
                            <div className="relative h-12 w-12 overflow-hidden rounded-full border border-[#d7ac3b]/50 bg-white p-1 shadow-md">
                                <Image
                                    src={settings.logoUrl || logoImg}
                                    alt="Women's House Logo"
                                    fill
                                    sizes="48px"
                                    className="object-contain"
                                />
                            </div>

                            <span className="font-black-ops-one text-xl tracking-wide text-[#d7ac3b]">
                                Women&apos;s House
                            </span>
                        </Link>

                        <p className="max-w-xs text-sm leading-7 text-[#887753]">
                            {pick(settings.footerAbout, locale) || t.footer.tagline}
                        </p>

                        {/* Social Links */}
                        <div className="mt-6 flex items-center gap-3">

                            {socials.map(({ href, label, Icon }) => (
                                <a
                                    key={label}
                                    href={href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label={label}
                                    className="flex h-10 w-10 items-center justify-center rounded-full border border-[#d7ac3b]/30 bg-white/70 text-[#b38a29] shadow-sm transition-all hover:-translate-y-1 hover:bg-[#d7ac3b] hover:text-white"
                                >
                                    <Icon className="h-4 w-4" />
                                </a>
                            ))}

                        </div>
                    </div>

                    {/* Quick Links */}
                    <div>
                        <h3 className="mb-5 text-base font-bold text-[#493b25]">
                            {t.footer.quickLinks}
                        </h3>

                        <ul className="space-y-3 text-sm text-[#887753]">
                            <li>
                                <Link href="/" className="transition-colors hover:text-[#b38a29]">
                                    {t.footer.home}
                                </Link>
                            </li>

                            <li>
                                <Link href="/shop" className="transition-colors hover:text-[#b38a29]">
                                    {t.footer.shop}
                                </Link>
                            </li>

                            <li>
                                <Link href="/about" className="transition-colors hover:text-[#b38a29]">
                                    {t.footer.about}
                                </Link>
                            </li>

                            <li>
                                <Link href="/contact" className="transition-colors hover:text-[#b38a29]">
                                    {t.footer.contact}
                                </Link>
                            </li>
                        </ul>
                    </div>

                    {/* Customer Care */}
                    <div>
                        <h3 className="mb-5 text-base font-bold text-[#493b25]">
                            {t.footer.customerCare}
                        </h3>

                        <ul className="space-y-3 text-sm text-[#887753]">
                            <li>
                                <Link href="/account" className="transition-colors hover:text-[#b38a29]">
                                    {t.footer.myAccount}
                                </Link>
                            </li>

                            <li>
                                <Link href="/cart" className="transition-colors hover:text-[#b38a29]">
                                    {t.footer.shoppingCart}
                                </Link>
                            </li>

                            <li>
                                <Link href="/track-order" className="transition-colors hover:text-[#b38a29]">
                                    {t.footer.trackOrder}
                                </Link>
                            </li>

                            <li>
                                <Link href="/faq" className="transition-colors hover:text-[#b38a29]">
                                    {t.footer.faqs}
                                </Link>
                            </li>
                        </ul>
                    </div>

                    {/* Contact Information */}
                    <div>
                        <h3 className="mb-5 text-base font-bold text-[#493b25]">
                            {t.footer.contactUs}
                        </h3>

                        <ul className="space-y-4 text-sm text-[#887753]">

                            <li className="flex items-start gap-3">
                                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#b38a29]" />

                                <a
                                    href={`mailto:${email}`}
                                    className="break-all transition-colors hover:text-[#b38a29]"
                                >
                                    {email}
                                </a>
                            </li>

                            <li className="flex items-center gap-3">
                                <Phone className="h-4 w-4 shrink-0 text-[#b38a29]" />

                                <a
                                    href={`tel:${phone}`}
                                    className="transition-colors hover:text-[#b38a29]"
                                >
                                    {phone}
                                </a>
                            </li>

                            {address && (
                                <li className="flex items-start gap-3">
                                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#b38a29]" />
                                    <span>{address}</span>
                                </li>
                            )}

                        </ul>
                    </div>

                </div>

                {/* Bottom Footer */}
                <div className="flex flex-col items-center justify-between gap-4 border-t border-[#d7ac3b]/25 py-6 text-center sm:flex-row sm:text-left">

                    <p className="text-xs text-[#887753]">
                        {t.footer.rights}
                    </p>

                    <div className="flex flex-wrap items-center justify-center gap-5 text-xs text-[#887753]">

                        <Link
                            href="/privacy-policy"
                            className="transition-colors hover:text-[#b38a29]"
                        >
                            {t.footer.privacy}
                        </Link>

                        <Link
                            href="/terms"
                            className="transition-colors hover:text-[#b38a29]"
                        >
                            {t.footer.terms}
                        </Link>

                        <Link href="/shipping-policy" className="transition-colors hover:text-[#b38a29]">
                            {t.footer.shipping}
                        </Link>

                        <Link
                            href="/return-policy"
                            className="transition-colors hover:text-[#b38a29]"
                        >
                            {t.footer.returns}
                        </Link>

                    </div>

                    <p className="flex items-center gap-1.5 text-xs text-[#887753]">
                        {t.footer.madeWith}
                        <Heart className="h-3.5 w-3.5 fill-[#d7ac3b] text-[#d7ac3b]" />
                        {t.footer.forWomen}
                    </p>

                </div>

            </div>
        </footer>
    );
}
