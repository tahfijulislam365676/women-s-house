"use client";

import { useActionState } from "react";
import { ROLE_LABEL } from "@/lib/admin/permissions";
import { changeMyPassword, createAdmin, setupOwner, type AccountState } from "@/lib/admin/account-actions";

const input = "mt-1 block w-full rounded-xl border border-[#d7ac3b]/30 bg-white/70 px-3 py-2 text-sm outline-none focus:border-[#d7ac3b]";
const actions = { setup: setupOwner, create: createAdmin, password: changeMyPassword };

export default function AccountForm({ kind }: { kind: keyof typeof actions }) {
    const [state, action, pending] = useActionState<AccountState, FormData>(actions[kind], {});
    const field = (name: string, label: string, type = "text") => (
        <label className="block text-sm font-semibold">
            {label}
            <input name={name} type={type} required className={input} autoComplete={type === "password" ? "new-password" : "off"} />
        </label>
    );

    return (
        <form action={action} className="max-w-md space-y-3 rounded-2xl border border-[#d7ac3b]/25 bg-white/60 p-5">
            {kind === "setup" && field("setupKey", "Setup key", "password")}
            {kind === "password" ? (
                field("current", "বর্তমান পাসওয়ার্ড", "password")
            ) : (
                <>
                    {field("fullName", "নাম")}
                    {field("email", "ইমেইল", "email")}
                </>
            )}
            {field("password", kind === "password" ? "নতুন পাসওয়ার্ড" : "পাসওয়ার্ড (কমপক্ষে ১০ অক্ষর)", "password")}
            {kind === "create" && (
                <>
                    <label className="block text-sm font-semibold">
                        Role
                        <select name="role" className={input} defaultValue="order_manager">
                            {Object.entries(ROLE_LABEL).map(([key, label]) => (
                                <option key={key} value={key}>{label}</option>
                            ))}
                        </select>
                    </label>
                    <label className="block text-sm font-semibold">
                        অবস্থা
                        <select name="status" className={input}>
                            <option value="active">সক্রিয়</option>
                            <option value="inactive">নিষ্ক্রিয়</option>
                        </select>
                    </label>
                    <label className="flex items-center gap-2 text-sm">
                        <input type="checkbox" name="confirmSuper" value="yes" />
                        সুপার অ্যাডমিন বানালে: আমি নিশ্চিত, তাকে সব ক্ষমতা দিচ্ছি
                    </label>
                </>
            )}
            {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
            {state.ok && <p role="status" className="text-sm text-green-700">{state.ok}</p>}
            <button type="submit" disabled={pending} className="rounded-xl bg-linear-to-r from-[#c2972b] to-[#e6c66f] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
                {kind === "password" ? "পাসওয়ার্ড বদলান" : "অ্যাডমিন তৈরি করুন"}
            </button>
        </form>
    );
}
