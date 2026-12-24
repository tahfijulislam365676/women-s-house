"use client";

import { useLocale, type Locale } from "@/lib/i18n/locale-provider";

const options: { value: Locale; label: string }[] = [
    { value: "bn", label: "বাংলা" },
    { value: "en", label: "EN" },
];

export default function LanguageSwitcher() {
    const { locale, setLocale, t } = useLocale();

    return (
        <div
            role="group"
            aria-label={t.header.languageAria}
            className="inline-flex items-center rounded-full border border-[#d7ac3b]/30 bg-white/55 p-0.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_4px_15px_rgba(180,135,35,0.06)] backdrop-blur-xl"
        >
            {options.map((option) => {
                const active = locale === option.value;

                return (
                    <button
                        key={option.value}
                        type="button"
                        lang={option.value}
                        aria-pressed={active}
                        onClick={() => setLocale(option.value)}
                        className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-all duration-300 active:scale-95 ${
                            active
                                ? "bg-linear-to-r from-[#c2972b] to-[#e6c66f] text-white shadow-[0_3px_10px_rgba(180,135,35,0.2)]"
                                : "text-[#766039] hover:bg-white/80 hover:text-[#c2972b]"
                        }`}
                    >
                        {option.label}
                    </button>
                );
            })}
        </div>
    );
}
