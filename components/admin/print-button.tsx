"use client";

export default function PrintButton() {
    return (
        <button
            type="button"
            onClick={() => window.print()}
            className="rounded-xl bg-linear-to-r from-[#c2972b] to-[#e6c66f] px-5 py-2.5 text-sm font-semibold text-white print:hidden"
        >
            প্রিন্ট করুন
        </button>
    );
}
