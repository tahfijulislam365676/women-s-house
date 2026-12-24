export default function AdminLoading() {
    return (
        <div role="status" aria-label="লোড হচ্ছে" className="animate-pulse space-y-6">
            <div className="h-8 w-48 rounded-lg bg-[#d7ac3b]/20" />
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {Array.from({ length: 8 }, (_, i) => (
                    <div key={i} className="h-24 rounded-2xl bg-[#d7ac3b]/15" />
                ))}
            </div>
            <div className="h-64 rounded-2xl bg-[#d7ac3b]/10" />
        </div>
    );
}
