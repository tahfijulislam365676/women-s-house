import { en } from "@/lib/i18n/dictionaries/en";
import { bn } from "@/lib/i18n/dictionaries/bn";
import type { Localized } from "./types";

/** Page headings in both languages (the client picks one). */
export const headings = {
    all: { bn: bn.shop.allProducts, en: en.shop.allProducts } as Localized,
    newArrivals: { bn: bn.shop.newArrivals, en: en.shop.newArrivals } as Localized,
    sale: { bn: bn.shop.sale, en: en.shop.sale } as Localized,
    search: { bn: bn.header.searchButton, en: en.header.searchButton } as Localized,
};
