import { getCategoryTree, getFilterOptions, listProducts } from "@/lib/catalog/queries";
import { parseListParams, type RawSearchParams } from "@/lib/catalog/params";
import type { ListParams, Localized } from "@/lib/catalog/types";
import CatalogView from "./catalog-view";

/** Server component: reads the URL filters, loads products, renders the shop UI. */
export default async function CatalogPage({
    searchParams,
    basePath,
    heading,
    preset,
    categorySlug,
    searchMode,
}: {
    searchParams: Promise<RawSearchParams>;
    basePath: string;
    heading: Localized;
    preset?: Partial<ListParams>;
    categorySlug?: string;
    searchMode?: boolean;
}) {
    const sp = await searchParams;
    const params = parseListParams(sp, { ...preset, category: categorySlug });

    const [result, categories, options] = await Promise.all([
        searchMode && !params.q
            ? Promise.resolve({ products: [], total: 0, page: 1, pageSize: 12 })
            : listProducts(params),
        getCategoryTree(),
        getFilterOptions(),
    ]);

    return (
        <CatalogView
            heading={heading}
            searchMode={searchMode}
            basePath={basePath}
            result={result}
            params={params}
            categories={categories}
            options={options}
            activeCategory={categorySlug}
        />
    );
}
