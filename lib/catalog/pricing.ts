import type { CatalogProduct, CatalogVariant } from "./types";

/**
 * Same rule the database uses in create_order():
 * - a variant with its own price uses that price (and its own discount),
 * - otherwise it follows the product price / discount.
 * This is for DISPLAY only. The real charge is always recalculated on the server.
 */
export function variantPrices(
    product: Pick<CatalogProduct, "price" | "discountPrice">,
    variant: Pick<CatalogVariant, "price" | "discountPrice"> | null
): { base: number; final: number } {
    if (!variant) {
        return {
            base: product.price,
            final: product.discountPrice ?? product.price,
        };
    }

    const base = variant.price ?? product.price;
    const final =
        variant.price !== null
            ? (variant.discountPrice ?? variant.price)
            : (variant.discountPrice ?? product.discountPrice ?? product.price);

    return { base, final };
}

export function discountPercent(base: number, final: number): number {
    if (base <= 0 || final >= base) return 0;
    return Math.round(((base - final) / base) * 100);
}
