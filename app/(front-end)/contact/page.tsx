import type { Metadata } from "next";
import ContentPage from "@/components/front-end/site/content-page";
import { getPublicSettings } from "@/lib/settings/queries";

export const metadata: Metadata = {
    title: "Contact Us | Women's House",
    alternates: { canonical: "/contact" },
};

export default async function Page() {
    const settings = await getPublicSettings();
    return <ContentPage pageKey="contact" content={settings.pages.contact} contact={{ email: settings.contactEmail, phone: settings.contactPhone, address: settings.address }} />;
}
