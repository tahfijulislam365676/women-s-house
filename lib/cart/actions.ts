"use server";

import { z } from "zod";
import { createPublicClient } from "@/lib/supabase/public";
import { reportError } from "@/lib/supabase/report";
import { variantPrices } from "@/lib/catalog/pricing";
import type { Localized } from "@/lib/catalog/types";

const inputSchema = z
    .array(
        z.object({
            variantId: z.string().uuid(),
            quantity: z.number().int().min(1).max(100),
        })
    )
    .max(50);

export type PricedLine = {
    variantId: string;
    status: "ok" | "out_of_stock" | "unavailable";
    quantity: number;
    available: number;
    productSlug?: string;
    name?: Localized;
    options?: Record<string, string>;
    image?: string | null;
    unitPrice?: number; // regular price
    finalPrice?: number; // price the customer pays
};

export type PricedCart = {
    ok: boolean;
    lines: PricedLine[];
    subtotal: number;
    itemDiscount: number;
    deliveryEstimate: number;
    zones: { districts: string[]; charge: number }[];
    minOrderAmount: number;
    grandTotal: number;
};

type VariantRow = {
    id: string;
    options: Record<string, string> | null;
    price: number | null;
    discount_price: number | null;
    stock_quantity: number;
    product: {
        slug: string;
        price: number;
        discount_price: number | null;
        product_translations: { locale: string; name: string }[];
        product_images: {
            url: string;
            variant_id: string | null;
            sort_order: number;
            is_primary: boolean;
        }[];
    };
};

const EMPTY_CART: PricedCart = {
    ok: false,
    lines: [],
    subtotal: 0,
    itemDiscount: 0,
    deliveryEstimate: 0,
    zones: [],
    minOrderAmount: 0,
    grandTotal: 0,
};

/**
 * Prices a cart on the server using the CURRENT database prices and stock.
 * The browser only sends variant ids and quantities; any price it might send is ignored.
 */
export async function priceCart(input: unknown): Promise<PricedCart> {
    const parsed = inputSchema.safeParse(input);
    if (!parsed.success) return EMPTY_CART;
    const requested = parsed.data;
    if (requested.length === 0) return { ...EMPTY_CART, ok: true };

    try {
        const supabase = createPublicClient();

        const [variantsResult, settingsResult, zonesResult] = await Promise.all([
            supabase
                .from("product_variants")
                .select(
                    `id, options, price, discount_price, stock_quantity,
                     product:products!inner(
                        slug, price, discount_price,
                        product_translations(locale, name),
                        product_images(url, variant_id, sort_order, is_primary)
                     )`
                )
                .eq("is_active", true)
                .in("id", requested.map((r) => r.variantId)),
            supabase
                .from("site_settings")
                .select("key, value")
                .in("key", ["default_delivery_charge", "min_order_amount"]),
            supabase.from("delivery_zones").select("districts, charge").eq("is_active", true),
        ]);
        if (variantsResult.error) throw variantsResult.error;

        const byId = new Map(
            (variantsResult.data as unknown as VariantRow[]).map((v) => [v.id, v])
        );
        const setting = (key: string): number => {
            const row = (settingsResult.data ?? []).find(
                (s: { key: string }) => s.key === key
            ) as { value: unknown } | undefined;
            const n = Number(row?.value);
            return Number.isFinite(n) ? n : 0;
        };

        let subtotal = 0;
        let itemDiscount = 0;
        let payable = 0;
        let allOk = true;

        const lines: PricedLine[] = requested.map((req) => {
            const v = byId.get(req.variantId);
            if (!v) {
                allOk = false;
                return {
                    variantId: req.variantId,
                    status: "unavailable",
                    quantity: req.quantity,
                    available: 0,
                };
            }

            const translations = v.product.product_translations ?? [];
            const bn = translations.find((t) => t.locale === "bn")?.name ?? "";
            const en = translations.find((t) => t.locale === "en")?.name ?? "";

            const images = [...(v.product.product_images ?? [])].sort(
                (a, b) =>
                    Number(b.is_primary) - Number(a.is_primary) ||
                    a.sort_order - b.sort_order
            );
            const image =
                images.find((i) => i.variant_id === v.id)?.url ??
                images.find((i) => !i.variant_id)?.url ??
                null;

            const { base, final } = variantPrices(
                {
                    price: Number(v.product.price),
                    discountPrice:
                        v.product.discount_price === null
                            ? null
                            : Number(v.product.discount_price),
                },
                {
                    price: v.price === null ? null : Number(v.price),
                    discountPrice:
                        v.discount_price === null ? null : Number(v.discount_price),
                }
            );

            const inStock = v.stock_quantity >= req.quantity;
            if (!inStock) allOk = false;
            else {
                subtotal += base * req.quantity;
                itemDiscount += (base - final) * req.quantity;
                payable += final * req.quantity;
            }

            return {
                variantId: v.id,
                status: inStock ? "ok" : "out_of_stock",
                quantity: req.quantity,
                available: v.stock_quantity,
                productSlug: v.product.slug,
                name: { bn: bn || en, en: en || bn },
                options: v.options ?? {},
                image,
                unitPrice: base,
                finalPrice: final,
            };
        });

        const deliveryEstimate = payable > 0 ? setting("default_delivery_charge") : 0;
        const minOrderAmount = setting("min_order_amount");

        return {
            ok: allOk && payable >= minOrderAmount,
            lines,
            subtotal,
            itemDiscount,
            deliveryEstimate,
            zones: ((zonesResult.data ?? []) as { districts: string[] | null; charge: number }[]).map((z) => ({
                districts: z.districts ?? [],
                charge: Number(z.charge),
            })),
            minOrderAmount,
            grandTotal: payable + deliveryEstimate,
        };
    } catch (error) {
        reportError("priceCart", error);
        return EMPTY_CART;
    }
}
