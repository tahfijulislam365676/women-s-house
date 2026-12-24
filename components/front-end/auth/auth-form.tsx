"use client";

import { useActionState } from "react";
import Link from "next/link";
import { useLocale } from "@/lib/i18n/locale-provider";
import { login, register, type AuthState } from "@/lib/auth/actions";
import PasswordInput from "./password-input";

const input =
    "w-full rounded-xl border border-[#d7ac3b]/30 bg-white/70 px-4 py-2.5 text-sm text-[#493b25] outline-none transition focus:border-[#d7ac3b] focus:ring-2 focus:ring-[#d7ac3b]/20";

export default function AuthForm({
    mode,
    next,
}: {
    mode: "login" | "register";
    next?: string | null;
}) {
    const { t } = useLocale();
    const [state, formAction, pending] = useActionState<AuthState, FormData>(
        mode === "login" ? login : register,
        {}
    );
    const isLogin = mode === "login";

    return (
        <section className="mx-auto w-full max-w-md px-4 py-8">
            <div className="rounded-2xl border border-[#d7ac3b]/25 bg-linear-to-br from-[#fffdf7] via-[#fffaf0] to-[#f8efd9] p-7 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_5px_25px_rgba(180,135,35,0.08)] backdrop-blur-xl">
                <h1 className="text-2xl font-bold text-[#493b25]">
                    {isLogin ? t.auth.loginTitle : t.auth.registerTitle}
                </h1>
                <p className="mt-2 text-sm text-[#766039]">
                    {isLogin ? t.auth.loginSubtitle : t.auth.registerSubtitle}
                </p>

                <form action={formAction} className="mt-6 space-y-4">
                    {next && <input type="hidden" name="next" value={next} />}

                    {!isLogin && (
                        <>
                            <label className="block">
                                <span className="mb-1.5 block text-sm font-semibold text-[#493b25]">{t.auth.fullName}</span>
                                <input name="fullName" type="text" required autoComplete="name" maxLength={80} className={input} />
                            </label>
                            <label className="block">
                                <span className="mb-1.5 block text-sm font-semibold text-[#493b25]">{t.auth.phone}</span>
                                <input name="phone" type="tel" autoComplete="tel" maxLength={20} className={input} />
                            </label>
                        </>
                    )}

                    <label className="block">
                        <span className="mb-1.5 block text-sm font-semibold text-[#493b25]">{t.auth.email}</span>
                        <input name="email" type="email" required autoComplete="email" className={input} />
                    </label>

                    <label className="block">
                        <span className="mb-1.5 block text-sm font-semibold text-[#493b25]">{t.auth.password}</span>
                        <PasswordInput
                            name="password"
                            minLength={8}
                            autoComplete={isLogin ? "current-password" : "new-password"}
                            className={input}
                        />
                        {!isLogin && <span className="mt-1 block text-xs text-[#766039]/80">{t.auth.passwordHint}</span>}
                        {isLogin && (
                            <Link href="/forgot-password" className="mt-2 block text-right text-xs font-semibold text-[#b58b2b] transition hover:text-[#c2972b]">
                                {t.auth.forgotLink}
                            </Link>
                        )}
                    </label>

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
                        {isLogin ? t.auth.signIn : t.auth.signUp}
                    </button>
                </form>

                <p className="mt-5 text-center text-sm text-[#766039]">
                    {isLogin ? t.auth.noAccount : t.auth.haveAccount}{" "}
                    <Link
                        href={isLogin ? "/register" : "/login"}
                        className="font-semibold text-[#b58b2b] transition hover:text-[#c2972b]"
                    >
                        {isLogin ? t.auth.signUp : t.auth.signIn}
                    </Link>
                </p>
            </div>
        </section>
    );
}
