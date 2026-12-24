"use client";

import { useLocale } from "@/lib/i18n/locale-provider";
import { removeFromWishlist } from "@/lib/wishlist/actions";
import type { CatalogProduct } from "@/lib/catalog/types";
import ProductCard from "@/components/front-end/shared/product-card";
import AccountNav from "./account-nav";

export default function WishlistView({ products }: { products: CatalogProduct[] }) {
    const { t } = useLocale();

    return (
        <section className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
            <AccountNav />
            <h1 className="mb-6 text-2xl font-bold text-[#493b25]">{t.wishlist.title}</h1>
            {products.length === 0 ? (
                <p className="text-sm text-[#766039]">{t.wishlist.empty}</p>
            ) : (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4">
                    {products.map((p) => (
                        <div key={p.id} className="space-y-2">
                            <ProductCard product={p} />
                            <form action={removeFromWishlist}>
                                <input type="hidden" name="productId" value={p.id} />
                                <button type="submit" className="w-full rounded-lg border border-[#d7ac3b]/30 bg-white/70 px-3 py-1.5 text-xs font-semibold text-[#766039] transition hover:border-red-200 hover:text-red-700">{t.wishlist.remove}</button>
                            </form>
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
}
