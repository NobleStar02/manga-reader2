import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import AuthCard, { FormSkeleton } from "@/components/account/AuthCard";
import LoginForm from "@/components/account/LoginForm";
import { firstParam, type SearchParams } from "@/components/account/search-params";
import { isMaintenanceExempt, safeNext } from "@/components/layout/paths";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Giriş yap" };

export default function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <AuthCard title="Giriş yap" description="Kütüphanenize, bildirimlerinize ve okuma geçmişinize erişin.">
      <Suspense fallback={<FormSkeleton />}>
        <LoginGate searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function LoginGate({ searchParams }: { searchParams: SearchParams }) {
  const raw = safeNext(firstParam((await searchParams).next));
  // Kimlik sayfalarına geri dönmek döngü yaratır.
  const next = isMaintenanceExempt(raw.split("?")[0]) ? "/" : raw;
  const s = await getSession();
  if (s) redirect(next);
  return <LoginForm next={next} />;
}
