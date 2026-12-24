"use client";

import { useActionState } from "react";
import { useLocale } from "@/lib/i18n/locale-provider";
import { updateProfile, type ProfileState } from "@/lib/account/actions";
import AccountNav from "./account-nav";

const input = "w-full rounded-xl border border-[#d7ac3b]/30 bg-white/70 px-4 py-2.5 text-sm text-[#493b25] outline-none transition focus:border-[#d7ac3b] focus:ring-2 focus:ring-[#d7ac3b]/20";

export default function ProfileForm({ fullName, phone, email }: { fullName: string; phone: string; email: string }) {
    const { t } = useLocale();
    const [state, action, pending] = useActionState<ProfileState, FormData>(updateProfile, {});

    return (
        <section className="mx-auto w-full max-w-2xl px-4 py-10">
            <AccountNav />
            <div className="rounded-2xl border border-[#d7ac3b]/25 bg-linear-to-br from-[#fffdf7] via-[#fffaf0] to-[#f8efd9] p-7">
                <h1 className="text-2xl font-bold text-[#493b25]">{t.profile.title}</h1>
                <form action={action} className="mt-6 space-y-4">
                    <label className="block"><span className="mb-1.5 block text-sm font-semibold text-[#493b25]">{t.auth.email}</span><input value={email} disabled readOnly className={`${input} opacity-60`} /></label>
                    <label className="block"><span className="mb-1.5 block text-sm font-semibold text-[#493b25]">{t.auth.fullName}</span><input name="fullName" required minLength={2} maxLength={80} defaultValue={fullName} className={input} /></label>
                    <label className="block"><span className="mb-1.5 block text-sm font-semibold text-[#493b25]">{t.auth.phone}</span><input name="phone" type="tel" maxLength={20} defaultValue={phone} className={input} /></label>
                    {state.error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{t.auth.errors.generic}</p>}
                    {state.ok && <p role="status" className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800">{t.profile.saved}</p>}
                    <button type="submit" disabled={pending} className="rounded-xl bg-linear-to-r from-[#c2972b] to-[#e6c66f] px-6 py-2.5 text-sm font-semibold text-white shadow-[0_3px_12px_rgba(180,135,35,0.18)] transition-all hover:shadow-[0_0_18px_rgba(215,172,59,0.35)] active:scale-95 disabled:cursor-wait disabled:opacity-60">{t.profile.save}</button>
                </form>
            </div>
        </section>
    );
}
