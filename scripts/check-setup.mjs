// Read-only check of the Supabase setup. Creates and changes nothing.
//   node --env-file=.env.local scripts/check-setup.mjs
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const fail = (message) => {
    console.log("✗ " + message);
    process.exit(1);
};

if (!url) fail("NEXT_PUBLIC_SUPABASE_URL নেই।");
if (!key.startsWith("sb_secret_") && !key.startsWith("eyJ"))
    fail("SUPABASE_SERVICE_ROLE_KEY আসল secret key নয়। Supabase → Project Settings → API Keys থেকে secret key বসান। এ জন্যই অর্ডার হয় না।");

const db = createClient(url, key, { auth: { persistSession: false } });

const orders = await db.from("orders").select("id").limit(1);
if (orders.error) fail("অর্ডার টেবিল পড়া যায়নি: " + orders.error.message);
console.log("✓ secret key ও অর্ডার টেবিল ঠিক আছে");

// An invalid key makes create_order stop before writing anything.
const probe = await db.rpc("create_order", {
    p_user_id: null, p_idempotency_key: "x", p_customer_name: "", p_phone: "", p_email: null,
    p_district: "", p_area: null, p_address_line: "", p_delivery_note: null,
    p_payment_method: "cod", p_coupon_code: null, p_items: [],
});
if (!probe.error?.message.includes("INVALID_IDEMPOTENCY_KEY"))
    fail("create_order ফাংশন সমস্যা: " + (probe.error?.message ?? "অপ্রত্যাশিত ফল"));
console.log("✓ অর্ডার ফাংশন আছে");

const owner = await db.from("profiles").select("is_owner").limit(1);
console.log(owner.error ? "✗ 009 migration চালানো হয়নি (UPGRADE_EXISTING.sql চালান)" : "✓ 009 migration চালানো আছে");
