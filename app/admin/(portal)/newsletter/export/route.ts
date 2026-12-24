import { connection } from "next/server";
import { NextResponse } from "next/server";
import { can, getSessionProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

/** CSV of subscribers. Only the signed-in Super Admin can download it. */
export async function GET() {
    await connection();

    const session = await getSessionProfile();
    if (!session || !session || !can(session, "newsletter.manage") || !session.isActive) {
        return new NextResponse("Forbidden", { status: 403 });
    }

    const supabase = await createClient();
    const { data, error } = await supabase
        .from("newsletter_subscribers")
        .select("email, is_active, subscribed_at, unsubscribed_at")
        .order("subscribed_at", { ascending: false })
        .limit(10000);
    if (error) return new NextResponse("Export failed", { status: 500 });

    // Cells starting with = + - @ are prefixed so spreadsheets never run them as formulas.
    const cell = (value: string) => {
        const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
        return `"${safe.replace(/"/g, '""')}"`;
    };
    const rows = (data ?? []) as { email: string; is_active: boolean; subscribed_at: string; unsubscribed_at: string | null }[];
    const csv = [
        "email,active,subscribed_at,unsubscribed_at",
        ...rows.map((r) => [cell(r.email), r.is_active ? "yes" : "no", r.subscribed_at, r.unsubscribed_at ?? ""].join(",")),
    ].join("\r\n");

    return new NextResponse("\uFEFF" + csv, {
        headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": 'attachment; filename="newsletter-subscribers.csv"',
            "Cache-Control": "no-store",
        },
    });
}
