import type { Metadata } from "next";
import ContentPage from "@/components/front-end/site/content-page";
import { getPublicSettings } from "@/lib/settings/queries";

export const metadata: Metadata = {
    title: "Terms & Conditions | Women's House",
    alternates: { canonical: "/terms" },
};

export default async function Page() {
    const settings = await getPublicSettings();
    return <ContentPage pageKey="terms" content={settings.pages.terms} />;
}
