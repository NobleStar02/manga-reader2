import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import Alert from "@/components/account/Alert";
import AuthCard, { FormSkeleton } from "@/components/account/AuthCard";
import RegisterForm from "@/components/account/RegisterForm";
import { linkCls } from "@/components/account/ui";
import { getSession } from "@/lib/session";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Kayıt ol" };

export default function RegisterPage() {
  return (
    <AuthCard title="Kayıt ol" description="Favorilerinizi takip edin, yorum yazın, yeni bölümlerden haberdar olun.">
      <Suspense fallback={<FormSkeleton rows={4} />}>
        <RegisterGate />
      </Suspense>
    </AuthCard>
  );
}

async function RegisterGate() {
  const s = await getSession();
  if (s) redirect("/hesap");
  const settings = await getSettings();
  if (!settings.registrationOpen) {
    return (
      <div className="space-y-3">
        <Alert tone="info">Yeni kayıtlar şu anda kapalı. Lütfen daha sonra tekrar deneyin.</Alert>
        <p className="text-sm text-stone-600 dark:text-stone-400">
          Hesabınız varsa{" "}
          <Link href="/giris" className={linkCls}>
            giriş yapın
          </Link>
          .
        </p>
      </div>
    );
  }
  return <RegisterForm showDevMail={process.env.NODE_ENV !== "production"} />;
}
