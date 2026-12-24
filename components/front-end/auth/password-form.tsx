"use client";

import { useActionState } from "react";
import Link from "next/link";
import { useLocale } from "@/lib/i18n/locale-provider";
import { requestPasswordReset, updatePassword, type AuthState } from "@/lib/auth/actions";
import PasswordInput from "./password-input";

const input =
    "w-full rounded-xl border border-[#d7ac3b]/30 bg-white/70 px-4 py-2.5 text-sm text-[#493b25] outline-none transition focus:border-[#d7ac3b] focus:ring-2 focus:ring-[#d7ac3b]/20";

export default function PasswordForm({ mode }: { mode: "forgot" | "reset" }) {
    const { t } = useLocale();
    const [state, action, pending] = useActionState<AuthState, FormData>(
        mode === "forgot" ? requestPasswordReset : updatePassword,
        {}
    );
    const forgot = mode === "forgot";

    return (
        <section className="mx-auto w-full max-w-md px-4 py-8">
            <div className="rounded-2xl border border-[#d7ac3b]/25 bg-linear-to-br from-[#fffdf7] via-[#fffaf0] to-[#f8efd9] p-7 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_5px_25px_rgba(180,135,35,0.08)]">
                <h1 className="text-2xl font-bold text-[#493b25]">{forgot ? t.auth.forgotTitle : t.auth.resetTitle}</h1>
                {forgot && <p className="mt-2 text-sm text-[#766039]">{t.auth.forgotSubtitle}</p>}

                <form action={action} className="mt-6 space-y-4">
                    {forgot ? (
                        <label className="block">
                            <span className="mb-1.5 block text-sm font-semibold text-[#493b25]">{t.auth.email}</span>
                            <input name="email" type="email" required autoComplete="email" className={input} />
                        </label>
                    ) : (
                        <>
                            <label className="block">
                                <span className="mb-1.5 block text-sm font-semibold text-[#493b25]">{t.auth.newPassword}</span>
                                <PasswordInput name="password" minLength={8} autoComplete="new-password" className={input} />
                                <span className="mt-1 block text-xs text-[#766039]/80">{t.auth.passwordHint}</span>
                            </label>
                            <label className="block">
                                <span className="mb-1.5 block text-sm font-semibold text-[#493b25]">{t.auth.confirmPassword}</span>
                                <PasswordInput name="confirm" minLength={8} autoComplete="new-password" className={input} />
                            </label>
                        </>
                    )}

                    {state.error && (
                        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                            {t.auth.errors[state.error] ?? t.auth.errors.generic}
                        </p>
                    )}
                    {state.info && (
                        <p role="status" className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800">
                            {t.auth.info[state.info] ?? ""}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={pending}
                        className="w-full rounded-xl bg-linear-to-r from-[#c2972b] to-[#e6c66f] px-5 py-3 text-sm font-semibold text-white shadow-[0_3px_12px_rgba(180,135,35,0.18)] transition-all hover:from-[#b58b2b] hover:to-[#d7ac3b] hover:shadow-[0_0_18px_rgba(215,172,59,0.35)] active:scale-95 disabled:cursor-wait disabled:opacity-60"
                    >
                        {forgot ? t.auth.sendLink : t.auth.updatePassword}
                    </button>
                </form>

                <p className="mt-5 text-center text-sm">
                    <Link href="/login" className="font-semibold text-[#b58b2b] transition hover:text-[#c2972b]">{t.auth.backToLogin}</Link>
                </p>
            </div>
        </section>
    );
}
