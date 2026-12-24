"use client";

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useSyncExternalStore,
    type ReactNode,
} from "react";
import { en, type Dictionary } from "./dictionaries/en";
import { bn } from "./dictionaries/bn";

export type Locale = "bn" | "en";

export const DEFAULT_LOCALE: Locale = "bn";
export const LOCALE_COOKIE = "wh-locale";

const dictionaries: Record<Locale, Dictionary> = { bn, en };

/* ---------- small external store so the choice persists (cookie) ---------- */

const listeners = new Set<() => void>();

function readLocale(): Locale {
    if (typeof document === "undefined") return DEFAULT_LOCALE;
    const match = document.cookie
        .split("; ")
        .find((row) => row.startsWith(`${LOCALE_COOKIE}=`));
    const value = match?.split("=")[1];
    return value === "en" || value === "bn" ? value : DEFAULT_LOCALE;
}

function subscribe(callback: () => void) {
    listeners.add(callback);
    return () => {
        listeners.delete(callback);
    };
}

function writeLocale(locale: Locale) {
    document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; SameSite=Lax`;
    listeners.forEach((listener) => listener());
}

/* ---------- context ---------- */

type LocaleContextValue = {
    locale: Locale;
    t: Dictionary;
    setLocale: (locale: Locale) => void;
};

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ children }: { children: ReactNode }) {
    const locale = useSyncExternalStore(
        subscribe,
        readLocale,
        () => DEFAULT_LOCALE
    );

    useEffect(() => {
        document.documentElement.lang = locale;
    }, [locale]);

    const setLocale = useCallback((next: Locale) => writeLocale(next), []);

    const value = useMemo<LocaleContextValue>(
        () => ({ locale, t: dictionaries[locale], setLocale }),
        [locale, setLocale]
    );

    return (
        <LocaleContext.Provider value={value}>
            {children}
        </LocaleContext.Provider>
    );
}

export function useLocale(): LocaleContextValue {
    const context = useContext(LocaleContext);
    if (!context) {
        throw new Error("useLocale must be used inside <LocaleProvider>");
    }
    return context;
}

/** Translate a menu label by its English key; falls back to the key itself. */
export function menuLabel(t: Dictionary, name: string): string {
    return t.menu[name] ?? name;
}
