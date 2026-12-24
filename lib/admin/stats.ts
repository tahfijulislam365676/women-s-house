export type OrderStat = {
    status: string;
    grand_total: number;
    placed_at: string;
    delivered_at: string | null;
    payment_method: string;
    payment_status: string;
    courier_name: string | null;
};

/** Calendar date (YYYY-MM-DD) in Bangladesh time. */
export function dhakaDate(value: string | Date): string {
    return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(new Date(value));
}

/** Revenue = totals of delivered orders, by delivery date. It is not profit. */
export function revenuePeriods(orders: OrderStat[], now: Date) {
    const today = dhakaDate(now);
    const weekStart = dhakaDate(new Date(now.getTime() - 6 * 86_400_000));
    const sum = (match: (day: string) => boolean) =>
        orders
            .filter((o) => o.status === "delivered" && match(dhakaDate(o.delivered_at ?? o.placed_at)))
            .reduce((total, o) => total + Number(o.grand_total), 0);
    return {
        today: sum((d) => d === today),
        week: sum((d) => d >= weekStart && d <= today),
        month: sum((d) => d.slice(0, 7) === today.slice(0, 7)),
        year: sum((d) => d.slice(0, 4) === today.slice(0, 4)),
    };
}

export function countBy(orders: OrderStat[], key: (o: OrderStat) => string): [string, number][] {
    const counts = new Map<string, number>();
    for (const o of orders) counts.set(key(o), (counts.get(key(o)) ?? 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1]);
}
