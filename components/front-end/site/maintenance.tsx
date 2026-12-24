"use client";

import { useLocale } from "@/lib/i18n/locale-provider";

export default function MaintenanceNotice() {
    const { t } = useLocale();
    return (
        <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
            <h1 className="font-black-ops-one text-3xl text-[#c2972b]">Women&apos;s House</h1>
            <h2 className="mt-6 text-2xl font-bold text-[#493b25]">{t.site.maintenanceTitle}</h2>
            <p className="mt-3 max-w-md text-[#766039]">{t.site.maintenanceText}</p>
        </div>
    );
}
