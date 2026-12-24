export const ROLE_LABEL = {
    super_admin: "সুপার অ্যাডমিন",
    operations_manager: "অপারেশনস ম্যানেজার",
    order_manager: "অর্ডার ম্যানেজার",
    product_manager: "প্রোডাক্ট ম্যানেজার",
    customer_support: "কাস্টমার সাপোর্ট",
} as const;
export type RoleKey = keyof typeof ROLE_LABEL;

/** Used only until migration 010 is run, so existing non-owner admins keep their access. */
export const LEGACY_PERMISSIONS = [
    "dashboard.view", "orders.view", "orders.update", "orders.cancel", "products.view", "products.create",
    "products.update", "products.delete", "categories.manage", "inventory.view", "inventory.update",
    "customers.view", "customers.update", "reviews.view", "reviews.manage", "coupons.manage",
    "delivery.manage", "homepage.manage", "newsletter.manage", "reports.view",
];
