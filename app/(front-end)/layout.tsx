import { ReactNode, Suspense } from "react";
import Footer from "@/components/layout/front-end/footer";
import Header from "@/components/layout/front-end/header";
import AnnouncementBar from "@/components/front-end/site/announcement-bar";
import MaintenanceGate from "@/components/front-end/site/maintenance-gate";
import { getPublicSettings } from "@/lib/settings/queries";

export default async function FrontendLayout({ children }: { children: ReactNode }) {
    const settings = await getPublicSettings();

    return (
        <>
            <AnnouncementBar announcement={settings.announcement} />
            <Header logoUrl={settings.logoUrl} />
            <main className='flex-1'>
                <Suspense fallback={null}>
                    <MaintenanceGate>{children}</MaintenanceGate>
                </Suspense>
            </main>
            <Footer settings={settings} />
        </>
    )
}
