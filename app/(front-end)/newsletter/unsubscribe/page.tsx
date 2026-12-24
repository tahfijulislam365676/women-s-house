import type { Metadata } from "next";
import NewsletterSection from "@/components/front-end/home/newsletter-section";

export const metadata: Metadata = { title: "Unsubscribe | Women's House", robots: { index: false } };

export default function UnsubscribePage() {
    return <NewsletterSection mode="unsubscribe" />;
}
