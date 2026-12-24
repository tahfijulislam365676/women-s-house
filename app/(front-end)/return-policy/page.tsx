import type { Metadata } from "next";
import ContentPage from "@/components/front-end/site/content-page";
import { getPublicSettings } from "@/lib/settings/queries";

export const metadata: Metadata = {
    title: "Return Policy | Women's House",
    alternates: { canonical: "/return-policy" },
};

export default async function Page() {
    const settings = await getPublicSettings();
    return <ContentPage pageKey="returns" content={settings.pages.returns} />;
}
