"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getSessionProfile } from "@/lib/auth/session";

export type WishlistState = { loggedIn: boolean; inWishlist: boolean };

const id = z.string().uuid();

export async function getWishlistState(productId: string): Promise<WishlistState> {
    if (!id.safeParse(productId).success) return { loggedIn: false, inWishlist: false };
    const session = await getSessionProfile();
    if (!session) return { loggedIn: false, inWishlist: false };

    const supabase = await createClient();
    const { data } = await supabase.from("wishlists").select("product_id").eq("user_id", session.userId).eq("product_id", productId).maybeSingle();
    return { loggedIn: true, inWishlist: Boolean(data) };
}

export async function toggleWishlist(productId: string): Promise<WishlistState> {
    if (!id.safeParse(productId).success) return { loggedIn: false, inWishlist: false };
    const session = await getSessionProfile();
    if (!session) return { loggedIn: false, inWishlist: false };

    const supabase = await createClient();
    const { data: existing } = await supabase.from("wishlists").select("product_id").eq("user_id", session.userId).eq("product_id", productId).maybeSingle();

    if (existing) {
        await supabase.from("wishlists").delete().eq("user_id", session.userId).eq("product_id", productId);
        return { loggedIn: true, inWishlist: false };
    }
    const { error } = await supabase.from("wishlists").insert({ user_id: session.userId, product_id: productId });
    if (error && error.code !== "23505") console.error("toggleWishlist failed", error.message);
    return { loggedIn: true, inWishlist: true };
}

export async function removeFromWishlist(formData: FormData): Promise<void> {
    const session = await getSessionProfile();
    if (!session) redirect("/login?next=/account/wishlist");
    const product = id.safeParse(formData.get("productId"));
    if (!product.success) return;

    const supabase = await createClient();
    await supabase.from("wishlists").delete().eq("user_id", session.userId).eq("product_id", product.data);
    redirect("/account/wishlist");
}
