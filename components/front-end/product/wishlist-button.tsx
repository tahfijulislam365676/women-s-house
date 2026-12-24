"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { useLocale } from "@/lib/i18n/locale-provider";
import { getWishlistState, toggleWishlist } from "@/lib/wishlist/actions";

export default function WishlistButton({ productId, slug }: { productId: string; slug: string }) {
    const { t } = useLocale();
    const router = useRouter();
    const [inWishlist, setInWishlist] = useState(false);
    const [pending, startTransition] = useTransition();

    useEffect(() => {
        let cancelled = false;
        getWishlistState(productId)
            .then((s) => !cancelled && setInWishlist(s.inWishlist))
            .catch(() => undefined);
        return () => {
            cancelled = true;
        };
    }, [productId]);

    function toggle() {
        startTransition(async () => {
            const state = await toggleWishlist(productId);
            if (!state.loggedIn) {
                router.push(`/login?next=${encodeURIComponent(`/product/${slug}`)}`);
                return;
            }
            setInWishlist(state.inWishlist);
        });
    }

    const label = inWishlist ? t.wishlist.remove : t.wishlist.add;
    return (
        <button
            type="button"
            onClick={toggle}
            disabled={pending}
            aria-pressed={inWishlist}
            aria-label={label}
            title={label}
            className="rounded-xl border border-[#d7ac3b]/40 bg-white/70 p-3 text-[#c2972b] transition-all hover:border-[#d7ac3b]/70 hover:shadow-[0_4px_15px_rgba(180,135,35,0.15)] active:scale-95 disabled:opacity-60"
        >
            <Heart className={`h-5 w-5 ${inWishlist ? "fill-[#d7ac3b]" : ""}`} />
        </button>
    );
}
