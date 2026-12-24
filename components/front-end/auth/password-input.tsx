"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useLocale } from "@/lib/i18n/locale-provider";

/** Password box with a show / hide eye button. */
export default function PasswordInput({
    name,
    autoComplete,
    required = true,
    minLength,
    maxLength = 72,
    className,
}: {
    name: string;
    autoComplete: string;
    required?: boolean;
    minLength?: number;
    maxLength?: number;
    className: string;
}) {
    const { t } = useLocale();
    const [visible, setVisible] = useState(false);

    return (
        <div className="relative">
            <input
                name={name}
                type={visible ? "text" : "password"}
                required={required}
                minLength={minLength}
                maxLength={maxLength}
                autoComplete={autoComplete}
                className={`${className} pr-11`}
            />
            <button
                type="button"
                onClick={() => setVisible((v) => !v)}
                aria-label={visible ? t.auth.hidePassword : t.auth.showPassword}
                aria-pressed={visible}
                title={visible ? t.auth.hidePassword : t.auth.showPassword}
                className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-[#9b8c72] transition hover:text-[#c2972b]"
            >
                {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
        </div>
    );
}
