import { requirePermission } from "@/lib/auth/session";
import SettingsForm from "@/components/admin/settings-form";
import { getPublicSettings } from "@/lib/settings/queries";
import type { RawSearchParams } from "@/lib/catalog/params";

export default async function AdminSettings({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
    await requirePermission("settings.manage");
    const sp = await searchParams;
    const saved = (Array.isArray(sp.saved) ? sp.saved[0] : sp.saved) === "1";
    const settings = await getPublicSettings();

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold sm:text-3xl">সেটিংস</h1>
            {saved && <p role="status" className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">সেভ হয়েছে। (ওয়েবসাইটে কয়েক সেকেন্ডের মধ্যে দেখা যাবে)</p>}
            <SettingsForm settings={settings} />
        </div>
    );
}

// Private per-request page.
export const instant = false;
