
export type ProductVariant = {
    id: string;

    options: {
        [key: string]: string;
    };

    price?: number;
    discountPrice?: number;

    stock: number;
    image?: string;
};

export type Product = {
    id: string;
    sku: string;
    name: string;
    slug: string;
    title: string;
    description: string;
    price: number;
    discountPrice?: number;
    images: string[];
    category: string;
    subcategory: string;
    variants: ProductVariant[];
    stock: number;
    rating?: number;
    reviewCount?: number;
    isNewArrival: boolean;
    isFeatured: boolean;
    isOnSale: boolean;
    status: "active" | "draft" | "archived";
};
