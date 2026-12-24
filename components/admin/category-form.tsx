"use client";

import { useActionState } from "react";
import Link from "next/link";
import { saveCategory, type CategoryFormState } from "@/lib/admin/category-actions";

export type AdminCategoryData = {
    id: string;
    parentId: string;
    slug: string;
    nameBn: string;
    nameEn: string;
    descBn: string;
    descEn: string;
    sortOrder: number;
    isActive: boolean;
    imageUrl: string | null;
};

const field =
    "w-full rounded-xl border border-[#d7ac3b]/30 bg-white/70 px-3 py-2 text-sm text-[#493b25] outline-none transition focus:border-[#d7ac3b] focus:ring-2 focus:ring-[#d7ac3b]/20";
const label = "mb-1.5 block text-sm font-semibold text-[#493b25]";

export default function CategoryForm({
    parents,
    category,
}: {
    parents: { id: string; name: string }[];
    category?: AdminCategoryData;
}) {
    const [state, action, pending] = useActionState<CategoryFormState, FormData>(saveCategory, {});

    return (
        <form action={action} className="space-y-5 rounded-2xl border border-[#d7ac3b]/25 bg-white/60 p-5">
            {category && <input type="hidden" name="id" value={category.id} />}
            {state.error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{state.error}</p>}

            <div className="grid gap-4 sm:grid-cols-2">
                <label><span className={label}>নাম (বাংলা)</span><input name="nameBn" defaultValue={category?.nameBn} maxLength={120} className={field} /></label>
                <label><span className={label}>Name (English)</span><input name="nameEn" defaultValue={category?.nameEn} maxLength={120} className={field} /></label>
                <label><span className={label}>বিবরণ (বাংলা)</span><textarea name="descBn" defaultValue={category?.descBn} rows={3} maxLength={1000} className={field} /></label>
                <label><span className={label}>Description (English)</span><textarea name="descEn" defaultValue={category?.descEn} rows={3} maxLength={1000} className={field} /></label>
                <label>
                    <span className={label}>Slug * (ওয়েব ঠিকানা)</span>
                    <input name="slug" required defaultValue={category?.slug} maxLength={80} pattern="[a-z0-9]+(-[a-z0-9]+)*" title="ছোট ইংরেজি অক্ষর, সংখ্যা ও হাইফেন" className={field} />
                </label>
                <label>
                    <span className={label}>প্যারেন্ট ক্যাটাগরি</span>
                    <select name="parentId" defaultValue={category?.parentId ?? ""} className={field}>
                        <option value="">— নেই (মূল ক্যাটাগরি) —</option>
                        {parents.filter((p) => p.id !== category?.id).map((p) => (
                            <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                    </select>
                </label>
                <label><span className={label}>ক্রম (ছোট সংখ্যা আগে)</span><input name="sortOrder" type="number" min={0} defaultValue={category?.sortOrder ?? 0} className={field} /></label>
                <label className="flex items-end gap-2 pb-2 text-sm">
                    <input type="checkbox" name="isActive" defaultChecked={category?.isActive ?? true} className="h-4 w-4 accent-[#c2972b]" />
                    সক্রিয় (দোকানে দেখাবে)
                </label>
            </div>

            <div>
                <span className={label}>ছবি</span>
                {category?.imageUrl && (
                    <div className="mb-3 flex items-center gap-4">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={category.imageUrl} alt="" className="h-20 w-20 rounded-xl object-cover" />
                        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="removeImage" className="h-4 w-4 accent-[#c2972b]" /> ছবি সরান</label>
                    </div>
                )}
                <input type="file" name="image" accept="image/jpeg,image/png,image/webp,image/avif" className="text-sm" />
            </div>

            <div className="flex gap-3">
                <button type="submit" disabled={pending} className="rounded-xl bg-linear-to-r from-[#c2972b] to-[#e6c66f] px-8 py-3 text-sm font-semibold text-white shadow-[0_3px_12px_rgba(180,135,35,0.18)] transition-all hover:shadow-[0_0_18px_rgba(215,172,59,0.35)] active:scale-95 disabled:cursor-wait disabled:opacity-60">
                    {pending ? "সেভ হচ্ছে..." : "সেভ করুন"}
                </button>
                <Link href="/admin/categories" className="rounded-xl border border-[#d7ac3b]/40 bg-white/60 px-6 py-3 text-sm font-semibold text-[#766039] transition hover:border-[#d7ac3b]/70 hover:text-[#c2972b]">বাতিল</Link>
            </div>
        </form>
    );
}
