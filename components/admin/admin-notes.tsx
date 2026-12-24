import { addNote } from "@/lib/admin/note-actions";
import { createClient } from "@/lib/supabase/server";

/** Internal notes, never shown to customers. */
export default async function AdminNotes({ type, id }: { type: "order" | "customer"; id: string }) {
    const supabase = await createClient();
    const { data, error } = await supabase
        .from("admin_notes")
        .select("id, body, created_at")
        .eq("entity_type", type)
        .eq("entity_id", id)
        .order("created_at", { ascending: false })
        .limit(50);

    return (
        <section className="rounded-2xl border border-[#d7ac3b]/25 bg-white/60 p-5 text-sm">
            <h2 className="mb-3 font-bold">অভ্যন্তরীণ নোট</h2>
            {error && <p className="text-red-700">নোট পড়া যায়নি। 010 migration চালানো আছে কি না দেখুন।</p>}
            <ul className="mb-3 space-y-2">
                {(data ?? []).map((n) => (
                    <li key={n.id}>
                        {n.body}
                        <span className="block text-xs text-[#766039]">{new Date(n.created_at).toLocaleString("bn-BD", { timeZone: "Asia/Dhaka" })}</span>
                    </li>
                ))}
            </ul>
            <form action={addNote} className="space-y-2">
                <input type="hidden" name="type" value={type} />
                <input type="hidden" name="id" value={id} />
                <textarea name="body" required maxLength={1000} rows={2} aria-label="নতুন নোট" className="w-full rounded-xl border border-[#d7ac3b]/30 bg-white/70 px-3 py-2" />
                <button type="submit" className="rounded-lg border border-[#d7ac3b]/40 bg-white/70 px-3 py-1.5 text-xs font-semibold">নোট যোগ করুন</button>
            </form>
        </section>
    );
}
