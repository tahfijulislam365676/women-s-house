"use client";

import { useLocale } from "@/lib/i18n/locale-provider";
import { deleteAddress, saveAddress } from "@/lib/account/actions";
import { DISTRICTS } from "@/lib/checkout/districts";
import AccountNav from "./account-nav";

export type SavedAddress = {
    id: string;
    label: string | null;
    recipient_name: string;
    phone: string;
    district: string;
    area: string | null;
    address_line: string;
    is_default: boolean;
};

const input = "w-full rounded-xl border border-[#d7ac3b]/30 bg-white/70 px-3 py-2 text-sm text-[#493b25] outline-none transition focus:border-[#d7ac3b] focus:ring-2 focus:ring-[#d7ac3b]/20";

function AddressForm({ address }: { address?: SavedAddress }) {
    const { locale, t } = useLocale();
    return (
        <form action={saveAddress} className="grid gap-3 sm:grid-cols-2">
            {address && <input type="hidden" name="id" value={address.id} />}
            <label><span className="mb-1 block text-xs text-[#766039]">{t.profile.label}</span><input name="label" maxLength={40} defaultValue={address?.label ?? ""} className={input} /></label>
            <label><span className="mb-1 block text-xs text-[#766039]">{t.profile.recipient}</span><input name="recipient" required minLength={2} maxLength={80} defaultValue={address?.recipient_name} className={input} /></label>
            <label><span className="mb-1 block text-xs text-[#766039]">{t.checkout.phone}</span><input name="phone" type="tel" required maxLength={20} defaultValue={address?.phone} className={input} /></label>
            <label>
                <span className="mb-1 block text-xs text-[#766039]">{t.checkout.district}</span>
                <select name="district" required defaultValue={address?.district ?? ""} className={input}>
                    <option value="" disabled>{t.checkout.selectDistrict}</option>
                    {DISTRICTS.map((d) => <option key={d.value} value={d.value}>{locale === "bn" ? d.bn : d.value}</option>)}
                </select>
            </label>
            <label><span className="mb-1 block text-xs text-[#766039]">{t.checkout.area}</span><input name="area" maxLength={100} defaultValue={address?.area ?? ""} className={input} /></label>
            <label className="sm:col-span-2"><span className="mb-1 block text-xs text-[#766039]">{t.checkout.address}</span><textarea name="line" required minLength={8} maxLength={300} rows={2} defaultValue={address?.address_line} className={input} /></label>
            <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="isDefault" defaultChecked={address?.is_default} className="h-4 w-4 accent-[#c2972b]" /> {t.profile.makeDefault}</label>
            <div className="sm:col-span-2"><button type="submit" className="rounded-xl bg-linear-to-r from-[#c2972b] to-[#e6c66f] px-6 py-2.5 text-sm font-semibold text-white shadow-[0_3px_12px_rgba(180,135,35,0.18)] transition-all hover:shadow-[0_0_18px_rgba(215,172,59,0.35)] active:scale-95">{t.profile.save}</button></div>
        </form>
    );
}

export default function AddressesView({ addresses, saved, failed }: { addresses: SavedAddress[]; saved: boolean; failed: boolean }) {
    const { locale, t } = useLocale();

    return (
        <section className="mx-auto w-full max-w-3xl px-4 py-10">
            <AccountNav />
            <h1 className="mb-4 text-2xl font-bold text-[#493b25]">{t.profile.addresses}</h1>
            {saved && <p role="status" className="mb-4 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800">{t.profile.saved}</p>}
            {failed && <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{t.auth.errors.invalid_input}</p>}

            {addresses.length === 0 && <p className="mb-4 text-sm text-[#766039]">{t.profile.none}</p>}

            <div className="space-y-4">
                {addresses.map((a) => (
                    <div key={a.id} className="rounded-2xl border border-[#d7ac3b]/25 bg-white/60 p-4">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="text-sm">
                                <p className="font-semibold text-[#493b25]">
                                    {a.label || a.recipient_name}
                                    {a.is_default && <span className="ml-2 rounded-full bg-[#f5e9cc] px-2 py-0.5 text-xs text-[#8d6720]">{t.profile.default}</span>}
                                </p>
                                <p className="text-[#766039]">{a.recipient_name} · {a.phone}</p>
                                <p className="text-[#766039]">{a.address_line}{a.area && `, ${a.area}`}, {locale === "bn" ? DISTRICTS.find((d) => d.value === a.district)?.bn ?? a.district : a.district}</p>
                            </div>
                            <form action={deleteAddress}>
                                <input type="hidden" name="id" value={a.id} />
                                <button type="submit" onClick={(e) => { if (!window.confirm(`${t.profile.delete}?`)) e.preventDefault(); }} className="rounded-lg border border-red-200 bg-white/70 px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-50">{t.profile.delete}</button>
                            </form>
                        </div>
                        <details className="mt-3">
                            <summary className="cursor-pointer text-sm font-semibold text-[#b58b2b]">{t.profile.edit}</summary>
                            <div className="mt-3"><AddressForm address={a} /></div>
                        </details>
                    </div>
                ))}

                <details className="rounded-2xl border border-[#d7ac3b]/25 bg-white/60 p-4" open={addresses.length === 0}>
                    <summary className="cursor-pointer text-sm font-bold text-[#493b25]">{t.profile.addAddress}</summary>
                    <div className="mt-3"><AddressForm /></div>
                </details>
            </div>
        </section>
    );
}
