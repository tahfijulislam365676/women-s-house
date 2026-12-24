"use client";

import { useCallback, useSyncExternalStore } from "react";

export type CartLine = { variantId: string; quantity: number };

const STORAGE_KEY = "wh-cart";
const MAX_QUANTITY = 100;
const EMPTY: CartLine[] = [];

const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedLines: CartLine[] = EMPTY;

function parse(raw: string | null): CartLine[] {
    if (!raw) return EMPTY;
    try {
        const data: unknown = JSON.parse(raw);
        if (!Array.isArray(data)) return EMPTY;
        const lines = data
            .filter(
                (l): l is CartLine =>
                    typeof l?.variantId === "string" &&
                    Number.isInteger(l?.quantity) &&
                    l.quantity > 0
            )
            .map((l) => ({
                variantId: l.variantId,
                quantity: Math.min(l.quantity, MAX_QUANTITY),
            }));
        return lines.length ? lines : EMPTY;
    } catch {
        return EMPTY;
    }
}

function getSnapshot(): CartLine[] {
    let raw: string | null = null;
    try {
        raw = window.localStorage.getItem(STORAGE_KEY);
    } catch {
        raw = null;
    }
    if (raw !== cachedRaw) {
        cachedRaw = raw;
        cachedLines = parse(raw);
    }
    return cachedLines;
}

function getServerSnapshot(): CartLine[] {
    return EMPTY;
}

function subscribe(callback: () => void) {
    listeners.add(callback);
    const onStorage = (event: StorageEvent) => {
        if (event.key === STORAGE_KEY) callback();
    };
    window.addEventListener("storage", onStorage);
    return () => {
        listeners.delete(callback);
        window.removeEventListener("storage", onStorage);
    };
}

function write(lines: CartLine[]) {
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
        /* storage may be blocked; the cart simply will not persist */
    }
    listeners.forEach((listener) => listener());
}

/**
 * Cart kept in the browser. It stores ONLY variant ids and quantities.
 * Prices are never stored here: the server prices the cart (see actions.ts).
 */
export function useCart() {
    const lines = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

    const add = useCallback((variantId: string, quantity = 1) => {
        const current = getSnapshot();
        const existing = current.find((l) => l.variantId === variantId);
        const next = existing
            ? current.map((l) =>
                  l.variantId === variantId
                      ? { ...l, quantity: Math.min(l.quantity + quantity, MAX_QUANTITY) }
                      : l
              )
            : [...current, { variantId, quantity: Math.min(quantity, MAX_QUANTITY) }];
        write(next);
    }, []);

    const setQuantity = useCallback((variantId: string, quantity: number) => {
        const safe = Math.max(1, Math.min(Math.floor(quantity), MAX_QUANTITY));
        write(
            getSnapshot().map((l) =>
                l.variantId === variantId ? { ...l, quantity: safe } : l
            )
        );
    }, []);

    const remove = useCallback((variantId: string) => {
        write(getSnapshot().filter((l) => l.variantId !== variantId));
    }, []);

    const clear = useCallback(() => write([]), []);

    const count = lines.reduce((sum, l) => sum + l.quantity, 0);

    return { lines, count, add, setQuantity, remove, clear };
}
