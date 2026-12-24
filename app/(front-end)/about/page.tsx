import type { Metadata } from "next";
import ContentPage from "@/components/front-end/site/content-page";
import { getPublicSettings } from "@/lib/settings/queries";

export const metadata: Metadata = {
    title: "About Us | Women's House",
    alternates: { canonical: "/about" },
};

export default async function Page() {
    const settings = await getPublicSettings();
    return <ContentPage pageKey="about" content={settings.pages.about} />;
}
