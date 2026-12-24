import type { ReactNode } from "react";
import MaintenanceNotice from "./maintenance";
import { getPublicSettings } from "@/lib/settings/queries";
import { getSessionProfile } from "@/lib/auth/session";

/** When maintenance mode is on, visitors see a notice; a signed-in Super Admin still sees the real site. */
export default async function MaintenanceGate({ children }: { children: ReactNode }) {
    const settings = await getPublicSettings();
    if (!settings.maintenance) return <>{children}</>;

    const session = await getSessionProfile();
    if (session?.role === "super_admin" && session.isActive) return <>{children}</>;

    return <MaintenanceNotice />;
}
