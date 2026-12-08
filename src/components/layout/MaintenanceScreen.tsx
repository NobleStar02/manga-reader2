"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isMaintenanceExempt } from "./paths";

/**
 * Bakım modunda yetkisiz kullanıcıya gösterilir. id="maintenance-page" görünür olduğunda
 * globals.css içindeki kural [data-site] işaretli bölümleri (başlık, içerik, altbilgi) gizler.
 */
export default function MaintenanceScreen({ siteName, signedIn }: { siteName: string; signedIn: boolean }) {
  const pathname = usePathname();
  if (isMaintenanceExempt(pathname)) return null;
  return (
    <main id="maintenance-page" className="flex min-h-screen flex-1 flex-col items-center justify-center px-4 py-16 text-center">
      <p className="text-sm font-semibold uppercase tracking-wide text-amber-600 dark:text-amber-400">{siteName}</p>
      <h1 className="mt-2 text-2xl font-bold text-stone-900 dark:text-stone-100">Bakımdayız</h1>
      <p className="mt-3 max-w-md text-stone-600 dark:text-stone-400">
        Site şu anda bakım çalışması nedeniyle geçici olarak kapalı. Lütfen biraz sonra tekrar deneyin.
      </p>
      {!signedIn && (
        <Link
          href="/giris"
          className="mt-6 text-sm text-amber-700 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:text-amber-400"
        >
          Yönetici girişi
        </Link>
      )}
    </main>
  );
}
