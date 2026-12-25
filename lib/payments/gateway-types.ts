// The gateways this code knows how to talk to. A new company needs its own entry here and in gateway.ts.
export const GATEWAYS = {
    sslcommerz: { label: "SSLCommerz", method: "online_gateway", fields: ["store_id", "store_passwd"] },
    aamarpay: { label: "aamarPay", method: "online_gateway", fields: ["store_id", "signature_key"] },
    bkash: { label: "bKash", method: "bkash", fields: ["appKey", "appSecret", "username", "password"] },
} as const;
export type GatewayId = keyof typeof GATEWAYS;
export const isGatewayId = (v: string): v is GatewayId => Object.hasOwn(GATEWAYS, v);
