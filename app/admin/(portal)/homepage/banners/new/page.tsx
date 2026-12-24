import { requirePermission } from "@/lib/auth/session";
import BannerForm from "@/components/admin/banner-form";

export default async function NewBannerPage() {
    await requirePermission("homepage.manage");
    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold sm:text-3xl">নতুন ব্যানার</h1>
            <BannerForm />
        </div>
    );
}

// Private per-request page.
export const instant = false;
