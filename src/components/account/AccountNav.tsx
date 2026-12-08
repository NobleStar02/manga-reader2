"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { focusRing } from "./ui";

export const ACCOUNT_NAV = [
  { href: "/hesap", label: "Genel bakış" },
  { href: "/hesap/kutuphane", label: "Kütüphanem" },
  { href: "/hesap/gecmis", label: "Okuma geçmişi" },
  { href: "/hesap/bildirimler", label: "Bildirimler" },
  { href: "/hesap/yorumlar", label: "Yorumlarım" },
  { href: "/hesap/profil", label: "Profil" },
  { href: "/hesap/okuma", label: "Okuma ayarları" },
  { href: "/hesap/bildirim-tercihleri", label: "Bildirim tercihleri" },
  { href: "/hesap/guvenlik", label: "Güvenlik" },
];

export default function AccountNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Hesap menüsü">
      <ul className="flex gap-1 overflow-x-auto pb-1 md:flex-col md:overflow-visible md:pb-0">
        {ACCOUNT_NAV.map((item) => {
          const active = pathname === item.href;
          return (
            <li key={item.href} className="shrink-0">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`block whitespace-nowrap rounded-md px-3 py-1.5 text-sm ${focusRing} ${
                  active
                    ? "bg-amber-100 font-medium text-amber-900 dark:bg-amber-900/40 dark:text-amber-100"
                    : "text-stone-600 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100"
                }`}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function AccountNavFallback() {
  return (
    <ul aria-hidden="true" className="flex gap-1 md:flex-col">
      {ACCOUNT_NAV.map((item) => (
        <li key={item.href} className="block whitespace-nowrap rounded-md px-3 py-1.5 text-sm text-stone-600 dark:text-stone-400">
          {item.label}
        </li>
      ))}
    </ul>
  );
}
