import type { Metadata } from "next";
import { Roboto, Black_Ops_One } from "next/font/google";
import "./globals.css";
import { LocaleProvider } from "@/lib/i18n/locale-provider";
import { getPublicSettings } from "@/lib/settings/queries";

const roboto = Roboto({
    variable: "--font-geist-roboto",
    subsets: ["latin"],
});

const blackOpsOne = Black_Ops_One({
    variable: "--font-black-ops-one",
    weight: "400",
    subsets: ["latin"],
});


export async function generateMetadata(): Promise<Metadata> {
    const settings = await getPublicSettings();

    const title = `${settings.siteName} | উইমেন্স হাউস - নারীদের অনলাইন ফ্যাশন শপ`;
    const description =
        "Women's House (উইমেন্স হাউস): বাংলাদেশে নারীদের অনলাইন ফ্যাশন শপ। পোশাক, বোরকা ও হিজাব, ব্যাগ, জুতা ও কসমেটিকস। Women's online fashion store in Bangladesh.";

    return {
        metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://womenshouse.shop"),
        title: { default: title, template: `%s` },
        description,
        applicationName: settings.siteName,
        openGraph: { type: "website", siteName: settings.siteName, locale: "bn_BD", title, description, images: ["/website_logo_512.png"] },
        twitter: { card: "summary" },
        // Code from Google Search Console (optional).
        verification: { google: process.env.GOOGLE_SITE_VERIFICATION || undefined },
        // One icon for every page, admin included: the uploaded favicon, else the logo, else the built-in one.
        icons: { icon: settings.faviconUrl || settings.logoUrl || "/favicon.ico" },
    };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
    return (
        <html
            lang="bn"
            className={`${roboto.variable} ${blackOpsOne.variable} h-full antialiased`}
        >
            <body className="min-h-full flex flex-col" cz-shortcut-listen="true">

                <LocaleProvider>{children}</LocaleProvider>

            </body>
        </html>
    );
}
