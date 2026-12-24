import type { ReactNode } from "react";
import { requireAdmin } from "@/lib/auth/session";
import { adminLogout } from "@/lib/auth/actions";
import { getPublicSettings } from "@/lib/settings/queries";
import { secretKeyMissing } from "@/lib/supabase/admin";
import AdminNav from "./admin-nav";

/** Every admin page renders inside this. A non-admin never gets past requireAdmin(). */
export default async function AdminShell({ children }: { children: ReactNode }) {
    const session = await requireAdmin();
    const settings = await getPublicSettings();
    const brandIcon = settings.faviconUrl || settings.logoUrl || "/favicon.ico";

    return (
        <div className="min-h-screen bg-[#fffaf0] text-[#493b25] lg:flex">
            <aside className="border-b border-[#d7ac3b]/25 bg-white/60 backdrop-blur-xl lg:min-h-screen lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r">
                <div className="flex items-center justify-between px-5 py-4 lg:block">
                    <div>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={brandIcon} alt="" width={40} height={40} className="mb-2 h-10 w-10 rounded-full object-cover" />
                        <p className="text-lg font-bold text-[#493b25]">Women&apos;s House</p>
                        <p className="text-xs text-[#766039]">অ্যাডমিন ড্যাশবোর্ড</p>
                    </div>
                    <p className="hidden pt-4 text-xs text-[#766039] lg:block">{session.fullName ?? session.email}</p>
                </div>
                <AdminNav isOwner={session.isOwner} permissions={session.permissions} />
                <form action={adminLogout} className="px-4 pb-6">
                    <button
                        type="submit"
                        className="w-full rounded-xl border border-[#d7ac3b]/40 bg-white/60 px-4 py-2 text-sm font-semibold text-[#766039] transition hover:border-[#d7ac3b]/70 hover:text-[#c2972b] active:scale-95"
                    >
                        সাইন আউট
                    </button>
                </form>
            </aside>
            <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 sm:py-8">{secretKeyMissing() && (
    <p role="alert" className="mb-4 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
        Supabase secret key সেট করা নেই। এটি ঠিক না করলে অর্ডার নেওয়া, অর্ডার ট্র্যাক ও নতুন অ্যাডমিন যোগ কাজ করবে না। .env.local (বা Hostinger)-এ SUPABASE_SERVICE_ROLE_KEY বসিয়ে সার্ভার আবার চালু করুন।
    </p>
)}
{children}</main>
        </div>
    );
}
