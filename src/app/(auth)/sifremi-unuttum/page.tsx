import type { Metadata } from "next";
import AuthCard from "@/components/account/AuthCard";
import ForgotPasswordForm from "@/components/account/ForgotPasswordForm";

export const metadata: Metadata = { title: "Şifremi unuttum" };

export default function ForgotPasswordPage() {
  return (
    <AuthCard title="Şifremi unuttum" description="Hesabınızın e-posta adresini girin; size bir sıfırlama bağlantısı gönderelim.">
      <ForgotPasswordForm />
    </AuthCard>
  );
}
