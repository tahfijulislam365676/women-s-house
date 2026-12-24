import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import WishlistView from "@/components/front-end/account/wishlist-view";
import PageFallback from "@/components/front-end/shared/page-fallback";
import { getSessionProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { mapProduct, PRODUCT_SELECT, type ProductRow } from "@/lib/catalog/mappers";

export const metadata: Metadata = { title: "My Wishlist | Women's House", robots: { index: false } };

async function Content() {
    const session = await getSessionProfile();
    if (!session) redirect("/login?next=/account/wishlist");

    const supabase = await createClient();
    const { data: rows } = await supabase.from("wishlists").select("product_id, created_at").eq("user_id", session.userId).order("created_at", { ascending: false }).limit(100);
    const ids = ((rows ?? []) as { product_id: string }[]).map((r) => r.product_id);

    let products: ReturnType<typeof mapProduct>[] = [];
    if (ids.length) {
        const { data } = await supabase.from("products").select(PRODUCT_SELECT).eq("status", "active").in("id", ids);
        const byId = new Map(((data ?? []) as unknown as ProductRow[]).map((r) => [r.id, mapProduct(r)]));
        products = ids.map((id) => byId.get(id)).filter((p): p is ReturnType<typeof mapProduct> => Boolean(p));
    }

    return <WishlistView products={products} />;
}

export default function WishlistPage() {
    return <Suspense fallback={<PageFallback />}><Content /></Suspense>;
}
