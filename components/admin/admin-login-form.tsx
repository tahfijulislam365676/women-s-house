"use client";

import { useActionState } from "react";
import { adminLogin, type AuthState } from "@/lib/auth/actions";
import PasswordInput from "@/components/front-end/auth/password-input";

const input = "w-full rounded-xl border border-[#d7ac3b]/30 bg-white/70 px-4 py-2.5 text-sm text-[#493b25] outline-none transition focus:border-[#d7ac3b] focus:ring-2 focus:ring-[#d7ac3b]/20";

const MESSAGES: Record<string, string> = {
    auth_failed: "ইমেইল বা পাসওয়ার্ড ভুল।",
    not_admin: "এই অ্যাকাউন্টের অ্যাডমিন অনুমতি নেই।",
    inactive: "এই অ্যাডমিন অ্যাকাউন্টটি নিষ্ক্রিয়।",
    missing: "এই অ্যাকাউন্টের প্রোফাইল পাওয়া যায়নি। Owner সেটআপ গাইড দেখুন।",
    db: "ডাটাবেস থেকে তথ্য পড়া যায়নি। Supabase সেটআপ পরীক্ষা করুন।",
    error: "ডাটাবেস থেকে তথ্য পড়া যায়নি। Supabase সেটআপ পরীক্ষা করুন।",
};

export default function AdminLoginForm({ initialError }: { initialError?: string }) {
    const [state, formAction, pending] = useActionState<AuthState, FormData>(adminLogin, {});
    const error = state.error ?? initialError;

    return (
        <section className="mx-auto w-full max-w-md px-4 py-8">
            <div className="rounded-2xl border border-[#d7ac3b]/25 bg-linear-to-br from-[#fffdf7] via-[#fffaf0] to-[#f8efd9] p-7 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_5px_25px_rgba(180,135,35,0.08)] backdrop-blur-xl">
                <h1 className="text-2xl font-bold text-[#493b25]">অ্যাডমিন লগইন</h1>
                <p className="mt-2 text-sm text-[#766039]">Women&apos;s House পরিচালনা প্যানেল</p>
                <form action={formAction} className="mt-6 space-y-4">
                    <label className="block">
                        <span className="mb-1.5 block text-sm font-semibold text-[#493b25]">ইমেইল</span>
                        <input name="email" type="email" required autoComplete="email" className={input} />
                    </label>
                    <label className="block">
                        <span className="mb-1.5 block text-sm font-semibold text-[#493b25]">পাসওয়ার্ড</span>
                        <PasswordInput name="password" minLength={8} autoComplete="current-password" className={input} />
                    </label>
                    {error && (
                        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                            {MESSAGES[error] ?? "লগইন করা যায়নি। আবার চেষ্টা করুন।"}
                        </p>
                    )}
                    <button type="submit" disabled={pending} className="w-full rounded-xl bg-linear-to-r from-[#c2972b] to-[#e6c66f] px-5 py-3 text-sm font-semibold text-white shadow-[0_3px_12px_rgba(180,135,35,0.18)] transition-all hover:from-[#b58b2b] hover:to-[#d7ac3b] hover:shadow-[0_0_18px_rgba(215,172,59,0.35)] active:scale-95 disabled:cursor-wait disabled:opacity-60">
                        সাইন ইন
                    </button>
                </form>
                <a href="/forgot-password" className="mt-4 block text-center text-sm font-semibold text-[#b58b2b]">পাসওয়ার্ড ভুলে গেছেন?</a>
            </div>
        </section>
    );
}
