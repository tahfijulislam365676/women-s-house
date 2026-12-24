/** Shown for a moment while a page reads the URL / session on the server. */
export default function PageFallback() {
    return (
        <div className="mx-auto flex min-h-[40vh] w-full max-w-7xl items-center justify-center px-4 py-16" role="status" aria-label="Loading">
            <span className="h-8 w-8 animate-spin rounded-full border-2 border-[#d7ac3b]/30 border-t-[#c2972b]" />
        </div>
    );
}
