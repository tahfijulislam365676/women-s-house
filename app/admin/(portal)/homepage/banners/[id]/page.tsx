import { notFound } from "next/navigation";
import { z } from "zod";
import { requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import BannerForm from "@/components/admin/banner-form";

function toLocalInput(iso: string | null): string {
    if (!iso) return "";
    return new Date(new Date(iso).getTime() + 6 * 60 * 60 * 1000).toISOString().slice(0, 16);
}

export default async function EditBannerPage({ params }: { params: Promise<{ id: string }> }) {
    await requirePermission("homepage.manage");
    const { id } = await params;
    if (!z.string().uuid().safeParse(id).success) notFound();

    const supabase = await createClient();
    const { data } = await supabase.from("banners").select("*, banner_translations(*)").eq("id", id).maybeSingle();
    if (!data) notFound();

    const tr = (locale: string) =>
        (data.banner_translations as { locale: string; heading: string | null; description: string | null; button_text: string | null }[]).find((t) => t.locale === locale);

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold sm:text-3xl">ব্যানার সম্পাদনা</h1>
            <BannerForm
                banner={{
                    id: data.id,
                    placement: data.placement,
                    link: data.link_url ?? "",
                    sortOrder: data.sort_order,
                    isActive: data.is_active,
                    startsAt: toLocalInput(data.starts_at),
                    endsAt: toLocalInput(data.ends_at),
                    imageUrl: data.image_url,
                    mobileImageUrl: data.mobile_image_url,
                    headingBn: tr("bn")?.heading ?? "", headingEn: tr("en")?.heading ?? "",
                    descriptionBn: tr("bn")?.description ?? "", descriptionEn: tr("en")?.description ?? "",
                    buttonBn: tr("bn")?.button_text ?? "", buttonEn: tr("en")?.button_text ?? "",
                }}
            />
        </div>
    );
}

// Private per-request page.
export const instant = false;
