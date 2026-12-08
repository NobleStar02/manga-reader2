import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import Alert from "@/components/account/Alert";
import AuthCard, { FormSkeleton } from "@/components/account/AuthCard";
import ResetPasswordForm from "@/components/account/ResetPasswordForm";
import { firstParam, type SearchParams } from "@/components/account/search-params";
import { linkCls } from "@/components/account/ui";

export const metadata: Metadata = { title: "Şifre sıfırla" };

export default function ResetPasswordPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <AuthCard title="Yeni şifre belirleyin">
      <Suspense fallback={<FormSkeleton />}>
        <ResetGate searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function ResetGate({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const token = firstParam(sp.token);
  if (firstParam(sp.error) || !token) {
    return (
      <div className="space-y-3">
        <Alert tone="error">Sıfırlama bağlantısı geçersiz ya da süresi dolmuş.</Alert>
        <Link href="/sifremi-unuttum" className={`text-sm ${linkCls}`}>
          Yeni bağlantı isteyin
        </Link>
      </div>
    );
  }
  return <ResetPasswordForm token={token} />;
}
