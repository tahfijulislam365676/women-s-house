import type { Metadata } from "next";
import ContentPage from "@/components/front-end/site/content-page";
import { getPublicSettings } from "@/lib/settings/queries";

export const metadata: Metadata = {
    title: "FAQs | Women's House",
    alternates: { canonical: "/faq" },
};

export default async function Page() {
    const settings = await getPublicSettings();
    return <ContentPage pageKey="faq" content={settings.pages.faq} />;
}
