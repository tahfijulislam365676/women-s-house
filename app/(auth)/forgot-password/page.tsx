import type { Metadata } from "next";
import PasswordForm from "@/components/front-end/auth/password-form";

export const metadata: Metadata = { title: "Reset password | Women's House", robots: { index: false } };

export default function ForgotPasswordPage() {
    return <PasswordForm mode="forgot" />;
}
