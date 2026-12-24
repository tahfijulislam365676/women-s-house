import type { ReactNode } from "react";

// A template is mounted again on each navigation, so the entry animation replays.
export default function Template({ children }: { children: ReactNode }) {
    return <div className="page-enter">{children}</div>;
}
