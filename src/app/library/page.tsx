import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { routes } from "@/lib/catalog";
import { getSeriesIndex, getViewerSession, requestNow } from "@/lib/queries";
import LibraryList from "@/components/library/LibraryList";

export const metadata: Metadata = {
  title: "Kütüphanem",
  description: "Okumaya devam ettiğiniz seriler ve kaldığınız yerler.",
};

export default function LibraryPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8">
      <Suspense
        fallback={
          <p className="text-sm text-stone-500" role="status">
            Yükleniyor…
          </p>
        }
      >
        <LibraryGate />
      </Suspense>
    </main>
  );
}

async function LibraryGate() {
  const now = await requestNow();
  const session = await getViewerSession();
  // Girişli kullanıcının kütüphanesi hesap panelindedir.
  if (session) redirect("/hesap/kutuphane");
  const index = await getSeriesIndex(now);
  return (
    <>
      <p className="mb-6 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100">
        <Link href={routes.login("/hesap/kutuphane")} className="font-semibold underline">
          Giriş yaparak
        </Link>{" "}
        kütüphanenizi tüm cihazlarda saklayın.
      </p>
      <LibraryList index={index} />
    </>
  );
}
