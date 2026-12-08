"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isMaintenanceExempt } from "./paths";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500";

export default function GuestLinks() {
  const pathname = usePathname();
  // Giriş sonrası bulunulan sayfaya dönülsün (kimlik sayfaları hariç).
  const next = pathname && pathname !== "/" && !isMaintenanceExempt(pathname) ? `?next=${encodeURIComponent(pathname)}` : "";
  return (
    <div className="flex items-center gap-1">
      <Link
        href={`/library`}
        className={`hidden rounded-md px-2.5 py-1 text-sm text-stone-600 hover:text-stone-900 sm:inline-block dark:text-stone-400 dark:hover:text-stone-100 ${focusRing}`}
      >
        Kaldığım yerler
      </Link>
      <Link
        href={`/giris${next}`}
        className={`rounded-md px-2.5 py-1 text-sm font-medium text-stone-700 hover:bg-stone-200 dark:text-stone-200 dark:hover:bg-stone-800 ${focusRing}`}
      >
        Giriş
      </Link>
      <Link
        href="/kayit"
        className={`rounded-md bg-amber-500 px-2.5 py-1 text-sm font-semibold text-stone-950 hover:bg-amber-400 ${focusRing}`}
      >
        Kayıt ol
      </Link>
    </div>
  );
}
