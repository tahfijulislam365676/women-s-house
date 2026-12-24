import { isSupabaseConfigured } from "./config";

/** Turns a Supabase / network error into readable text (the raw object prints as {}). */
function describe(error: unknown): string {
    if (error && typeof error === "object") {
        const e = error as { message?: string; code?: string; details?: string; hint?: string; cause?: unknown };
        const parts = [e.message, e.code && `code: ${e.code}`, e.details, e.hint && `hint: ${e.hint}`]
            .filter(Boolean)
            .join(" | ");
        const cause = e.cause instanceof Error ? ` (cause: ${e.cause.message})` : "";
        if (parts) return parts + cause;
    }
    return String(error);
}

/** Logs a data-loading problem, but stays quiet while Supabase is simply not set up yet. */
export function reportError(where: string, error: unknown): void {
    if (!isSupabaseConfigured()) return;
    console.error(`${where} failed: ${describe(error)}`);
}
