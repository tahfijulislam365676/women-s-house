"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ImagePlus, Plus, Trash2 } from "lucide-react";
import { saveProduct, type ProductFormState } from "@/lib/admin/product-actions";
import type { AdminCategory } from "@/lib/admin/queries";

export type AdminVariantInput = {
    id?: string;
    sku: string;
    size: string;
    color: string;
    price: string;
    discountPrice: string;
    stock: number;
    adjust: string;
};

export type AdminProductData = {
    id: string;
    sku: string;
    slug: string;
    categoryId: string;
    subcategoryId: string;
    price: string;
    discountPrice: string;
    status: "draft" | "active" | "archived";
    isNewArrival: boolean;
    isFeatured: boolean;
    isOnSale: boolean;
    nameBn: string;
    nameEn: string;
    titleBn: string;
    titleEn: string;
    descBn: string;
    descEn: string;
    variants: AdminVariantInput[];
    images: { id: string; url: string; isPrimary: boolean }[];
};

const field =
    "w-full rounded-xl border border-[#d7ac3b]/30 bg-white/70 px-3 py-2 text-sm text-[#493b25] outline-none transition focus:border-[#d7ac3b] focus:ring-2 focus:ring-[#d7ac3b]/20";
const card =
    "rounded-2xl border border-[#d7ac3b]/25 bg-white/60 p-5 shadow-[0_5px_25px_rgba(180,135,35,0.06)]";
const label = "mb-1.5 block text-sm font-semibold text-[#493b25]";

const emptyVariant = (): AdminVariantInput => ({
    sku: "",
    size: "",
    color: "",
    price: "",
    discountPrice: "",
    stock: 0,
    adjust: "0",
});

export default function ProductForm({
    categories,
    product,
}: {
    categories: AdminCategory[];
    product?: AdminProductData;
}) {
    const [state, formAction, pending] = useActionState<ProductFormState, FormData>(saveProduct, {});

    const [categoryId, setCategoryId] = useState(product?.categoryId ?? "");
    const [variants, setVariants] = useState<AdminVariantInput[]>(
        product?.variants.length ? product.variants : [emptyVariant()]
    );
    const [removed, setRemoved] = useState<string[]>([]);
    const [primaryId, setPrimaryId] = useState(
        product?.images.find((i) => i.isPrimary)?.id ?? ""
    );
    const [previews, setPreviews] = useState<string[]>([]);

    useEffect(() => {
        return () => previews.forEach((url) => URL.revokeObjectURL(url));
    }, [previews]);

    const parents = categories.filter((c) => !c.parentId);
    const children = useMemo(
        () => categories.filter((c) => c.parentId === categoryId),
        [categories, categoryId]
    );

    const variantsJson = JSON.stringify(
        variants.map((v) => ({
            id: v.id ?? null,
            sku: v.sku,
            size: v.size,
            color: v.color,
            price: v.price === "" ? null : Number(v.price),
            discountPrice: v.discountPrice === "" ? null : Number(v.discountPrice),
            stock: Number(v.stock) || 0,
            adjust: Math.trunc(Number(v.adjust)) || 0,
            isActive: true,
        }))
    );

    function updateVariant(index: number, patch: Partial<AdminVariantInput>) {
        setVariants((list) => list.map((v, i) => (i === index ? { ...v, ...patch } : v)));
    }

    const visibleImages = product?.images.filter((i) => !removed.includes(i.id)) ?? [];

    return (
        <form action={formAction} className="space-y-6">
            {product && <input type="hidden" name="id" value={product.id} />}
            <input type="hidden" name="variants" value={variantsJson} />
            <input type="hidden" name="removeImageIds" value={JSON.stringify(removed)} />
            <input type="hidden" name="primaryImageId" value={primaryId} />

            {state.error && (
                <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                    {state.error}
                </p>
            )}

            {/* Basic info */}
            <section className={card}>
                <h2 className="mb-4 font-bold">মূল তথ্য</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                    <label>
                        <span className={label}>নাম (বাংলা)</span>
                        <input name="nameBn" defaultValue={product?.nameBn} maxLength={200} className={field} />
                    </label>
                    <label>
                        <span className={label}>Name (English)</span>
                        <input name="nameEn" defaultValue={product?.nameEn} maxLength={200} className={field} />
                    </label>
                    <label>
                        <span className={label}>শিরোনাম (বাংলা)</span>
                        <input name="titleBn" defaultValue={product?.titleBn} maxLength={300} className={field} />
                    </label>
                    <label>
                        <span className={label}>Title (English)</span>
                        <input name="titleEn" defaultValue={product?.titleEn} maxLength={300} className={field} />
                    </label>
                    <label>
                        <span className={label}>বিবরণ (বাংলা)</span>
                        <textarea name="descBn" defaultValue={product?.descBn} rows={5} maxLength={5000} className={field} />
                    </label>
                    <label>
                        <span className={label}>Description (English)</span>
                        <textarea name="descEn" defaultValue={product?.descEn} rows={5} maxLength={5000} className={field} />
                    </label>
                </div>
            </section>

            {/* Price & catalogue */}
            <section className={card}>
                <h2 className="mb-4 font-bold">দাম ও ক্যাটাগরি</h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <label>
                        <span className={label}>SKU *</span>
                        <input name="sku" required defaultValue={product?.sku} maxLength={60} pattern="[A-Za-z0-9._\-]+" title="ইংরেজি অক্ষর, সংখ্যা, - _ ." className={field} />
                    </label>
                    <label>
                        <span className={label}>Slug (ফাঁকা রাখলে নিজে তৈরি হবে)</span>
                        <input name="slug" defaultValue={product?.slug} maxLength={120} pattern="[a-z0-9]+(-[a-z0-9]+)*" title="ছোট ইংরেজি অক্ষর, সংখ্যা ও হাইফেন" className={field} />
                    </label>
                    <label>
                        <span className={label}>অবস্থা</span>
                        <select name="status" defaultValue={product?.status ?? "draft"} className={field}>
                            <option value="draft">ড্রাফট (দোকানে দেখাবে না)</option>
                            <option value="active">প্রকাশিত</option>
                            <option value="archived">আর্কাইভড</option>
                        </select>
                    </label>
                    <label>
                        <span className={label}>মূল দাম (৳) *</span>
                        <input name="price" type="number" step="0.01" min={0} required defaultValue={product?.price} className={field} />
                    </label>
                    <label>
                        <span className={label}>ছাড়ের দাম (৳)</span>
                        <input name="discountPrice" type="number" step="0.01" min={0} defaultValue={product?.discountPrice} className={field} />
                    </label>
                    <div />
                    <label>
                        <span className={label}>ক্যাটাগরি</span>
                        <select
                            name="categoryId"
                            value={categoryId}
                            onChange={(e) => setCategoryId(e.target.value)}
                            className={field}
                        >
                            <option value="">— বাছাই করুন —</option>
                            {parents.map((c) => (
                                <option key={c.id} value={c.id}>{c.name}</option>
                            ))}
                        </select>
                    </label>
                    <label>
                        <span className={label}>সাবক্যাটাগরি</span>
                        <select
                            key={categoryId}
                            name="subcategoryId"
                            defaultValue={children.some((c) => c.id === product?.subcategoryId) ? product?.subcategoryId : ""}
                            className={field}
                        >
                            <option value="">— বাছাই করুন —</option>
                            {children.map((c) => (
                                <option key={c.id} value={c.id}>{c.name}</option>
                            ))}
                        </select>
                    </label>
                </div>

                <div className="mt-5 flex flex-wrap gap-6 text-sm">
                    <label className="flex items-center gap-2">
                        <input type="checkbox" name="isNewArrival" defaultChecked={product?.isNewArrival} className="h-4 w-4 accent-[#c2972b]" />
                        নতুন কালেকশন
                    </label>
                    <label className="flex items-center gap-2">
                        <input type="checkbox" name="isFeatured" defaultChecked={product?.isFeatured} className="h-4 w-4 accent-[#c2972b]" />
                        ফিচার্ড পণ্য
                    </label>
                    <label className="flex items-center gap-2">
                        <input type="checkbox" name="isOnSale" defaultChecked={product?.isOnSale} className="h-4 w-4 accent-[#c2972b]" />
                        সেলে আছে
                    </label>
                </div>
            </section>

            {/* Variants */}
            <section className={card}>
                <div className="mb-1 flex items-center justify-between">
                    <h2 className="font-bold">ভ্যারিয়েন্ট ও স্টক</h2>
                    <button
                        type="button"
                        onClick={() => setVariants((l) => [...l, emptyVariant()])}
                        className="flex items-center gap-1.5 rounded-lg border border-[#d7ac3b]/30 bg-white/70 px-3 py-1.5 text-xs font-semibold text-[#766039] transition hover:border-[#d7ac3b]/70 hover:text-[#c2972b] active:scale-95"
                    >
                        <Plus className="h-3.5 w-3.5" /> ভ্যারিয়েন্ট যোগ
                    </button>
                </div>
                <p className="mb-4 text-xs text-[#766039]">
                    প্রতিটি পণ্যে কমপক্ষে একটি ভ্যারিয়েন্ট লাগবে। সাইজ/রং না থাকলে ফাঁকা রাখুন। দাম ফাঁকা রাখলে পণ্যের দামই প্রযোজ্য হবে।
                    পুরোনো ভ্যারিয়েন্টের স্টক বদলাতে &quot;স্টক যোগ/বিয়োগ&quot; ঘরে সংখ্যা দিন (যেমন +5 বা -2), এতে ইতিহাস জমা থাকে।
                </p>

                <div className="space-y-3">
                    {variants.map((v, i) => (
                        <div key={v.id ?? `new-${i}`} className="grid grid-cols-2 gap-3 rounded-xl border border-[#d7ac3b]/20 bg-white/50 p-3 sm:grid-cols-4 lg:grid-cols-8">
                            <label className="col-span-2">
                                <span className="mb-1 block text-xs text-[#766039]">SKU *</span>
                                <input value={v.sku} onChange={(e) => updateVariant(i, { sku: e.target.value })} required maxLength={60} className={field} />
                            </label>
                            <label>
                                <span className="mb-1 block text-xs text-[#766039]">সাইজ</span>
                                <input value={v.size} onChange={(e) => updateVariant(i, { size: e.target.value })} maxLength={30} className={field} />
                            </label>
                            <label>
                                <span className="mb-1 block text-xs text-[#766039]">রং</span>
                                <input value={v.color} onChange={(e) => updateVariant(i, { color: e.target.value })} maxLength={30} className={field} />
                            </label>
                            <label>
                                <span className="mb-1 block text-xs text-[#766039]">দাম</span>
                                <input type="number" min={0} step="0.01" value={v.price} onChange={(e) => updateVariant(i, { price: e.target.value })} className={field} />
                            </label>
                            <label>
                                <span className="mb-1 block text-xs text-[#766039]">ছাড়ের দাম</span>
                                <input type="number" min={0} step="0.01" value={v.discountPrice} onChange={(e) => updateVariant(i, { discountPrice: e.target.value })} className={field} />
                            </label>
                            {v.id ? (
                                <label>
                                    <span className="mb-1 block text-xs text-[#766039]">স্টক: {v.stock} (যোগ/বিয়োগ)</span>
                                    <input type="number" step="1" value={v.adjust} onChange={(e) => updateVariant(i, { adjust: e.target.value })} className={field} />
                                </label>
                            ) : (
                                <label>
                                    <span className="mb-1 block text-xs text-[#766039]">শুরুর স্টক</span>
                                    <input type="number" min={0} step="1" value={v.stock} onChange={(e) => updateVariant(i, { stock: Number(e.target.value) })} className={field} />
                                </label>
                            )}
                            <div className="flex items-end">
                                <button
                                    type="button"
                                    onClick={() => setVariants((l) => l.filter((_, idx) => idx !== i))}
                                    disabled={variants.length === 1}
                                    aria-label="ভ্যারিয়েন্ট সরান"
                                    className="rounded-lg border border-red-200 bg-white/70 p-2.5 text-red-700 transition hover:bg-red-50 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    <Trash2 className="h-4 w-4" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            {/* Images */}
            <section className={card}>
                <h2 className="mb-4 font-bold">ছবি</h2>

                {visibleImages.length > 0 && (
                    <div className="mb-4 grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-6">
                        {visibleImages.map((img) => (
                            <div key={img.id} className="space-y-2">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={img.url} alt="" className={`aspect-4/5 w-full rounded-xl object-cover ${primaryId === img.id ? "ring-2 ring-[#c2972b]" : ""}`} />
                                <label className="flex items-center gap-1.5 text-xs">
                                    <input type="radio" name="primaryPick" checked={primaryId === img.id} onChange={() => setPrimaryId(img.id)} className="accent-[#c2972b]" />
                                    মূল ছবি
                                </label>
                                <button
                                    type="button"
                                    onClick={() => setRemoved((l) => [...l, img.id])}
                                    className="text-xs font-semibold text-red-700 hover:underline"
                                >
                                    সরান
                                </button>
                            </div>
                        ))}
                    </div>
                )}

                <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-[#d7ac3b]/40 bg-white/50 px-4 py-8 text-center text-sm text-[#766039] transition hover:border-[#d7ac3b]">
                    <ImagePlus className="h-6 w-6 text-[#c2972b]" />
                    নতুন ছবি বাছাই করুন (JPG, PNG, WebP, AVIF — প্রতিটি সর্বোচ্চ ৫ MB)
                    <input
                        type="file"
                        name="newImages"
                        accept="image/jpeg,image/png,image/webp,image/avif"
                        multiple
                        className="sr-only"
                        onChange={(e) => {
                            const files = Array.from(e.target.files ?? []);
                            setPreviews(files.map((f) => URL.createObjectURL(f)));
                        }}
                    />
                </label>

                {previews.length > 0 && (
                    <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-6">
                        {previews.map((src) => (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img key={src} src={src} alt="" className="aspect-4/5 w-full rounded-xl object-cover" />
                        ))}
                    </div>
                )}
            </section>

            <div className="flex flex-wrap gap-3">
                <button
                    type="submit"
                    disabled={pending}
                    className="rounded-xl bg-linear-to-r from-[#c2972b] to-[#e6c66f] px-8 py-3 text-sm font-semibold text-white shadow-[0_3px_12px_rgba(180,135,35,0.18)] transition-all hover:from-[#b58b2b] hover:to-[#d7ac3b] hover:shadow-[0_0_18px_rgba(215,172,59,0.35)] active:scale-95 disabled:cursor-wait disabled:opacity-60"
                >
                    {pending ? "সেভ হচ্ছে..." : "সেভ করুন"}
                </button>
                <Link
                    href="/admin/products"
                    className="rounded-xl border border-[#d7ac3b]/40 bg-white/60 px-6 py-3 text-sm font-semibold text-[#766039] transition hover:border-[#d7ac3b]/70 hover:text-[#c2972b]"
                >
                    বাতিল
                </Link>
            </div>
        </form>
    );
}
