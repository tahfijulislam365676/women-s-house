import { redirect } from "next/navigation";

export const instant = false;

// The gateway settings now live on the payments page.
export default function GatewayPage() {
    redirect("/admin/payments");
}
