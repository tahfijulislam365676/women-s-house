import type { Metadata } from "next";
import CartView from "@/components/front-end/cart/cart-view";

export const metadata: Metadata = {
    title: "Cart | Women's House",
    robots: { index: false },
};

export default function CartPage() {
    return <CartView />;
}
