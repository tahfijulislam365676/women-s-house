
export default function Loading() {
    return (
        <div className="flex min-h-[60vh] w-full flex-col items-center justify-center gap-6 bg-[#fffaf0]">

            {/* Loading Animation */}
            <div className="relative flex h-20 w-20 items-center justify-center">
                <div className="absolute inset-0 animate-spin rounded-full border-[3px] border-[#d7ac3b]/20 border-t-[#d7ac3b]" />

                <div className="h-12 w-12 animate-pulse rounded-full bg-linear-to-br from-[#e8c96e] to-[#b58b2b] shadow-lg shadow-[#d7ac3b]/30" />
            </div>

            {/* Brand Name */}
            <div className="text-center">
                <h2 className="font-black-ops-one text-2xl tracking-wider text-[#493b25]">
                    Women's House
                </h2>

                <p className="mt-2 text-sm tracking-[0.25em] text-[#b58b2b]">
                    PLEASE WAIT...
                </p>
            </div>

            {/* Loading Bar */}
            <div className="h-1 w-36 overflow-hidden rounded-full bg-[#d7ac3b]/20">
                <div className="h-full w-1/2 animate-pulse rounded-full bg-[#d7ac3b]" />
            </div>

        </div>
    );
}
