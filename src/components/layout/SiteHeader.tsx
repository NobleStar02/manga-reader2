"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { routes } from "@/lib/catalog";
import { hidesSiteChrome } from "./paths";
import ThemeToggle from "./ThemeToggle";

const NAV = [{ href: routes.home(), label: "Seriler" }];

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500";

/** account: sunucuda oturuma göre hazırlanan bölüm (bildirim zili + kullanıcı menüsü veya giriş bağlantıları). */
export default function SiteHeader({ account }: { account?: ReactNode }) {
  const pathname = usePathname();
  if (hidesSiteChrome(pathname)) return null;

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200 bg-background/85 backdrop-blur dark:border-stone-800">
      <div className="mx-auto flex h-12 max-w-6xl items-center gap-4 px-4">
        <Link href={routes.home()} className={`rounded text-sm font-bold tracking-tight ${focusRing}`}>
          Manga Okuyucu
        </Link>
        <nav aria-label="Ana menü" className="flex flex-1 items-center gap-1">
          {NAV.map((item) => {
            const active = pathname === "/" || pathname?.startsWith("/series/");
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-md px-2.5 py-1 text-sm ${focusRing} ${
                  active
                    ? "bg-stone-200 font-medium text-stone-900 dark:bg-stone-800 dark:text-stone-100"
                    : "text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center gap-1">
          <ThemeToggle />
          {account}
        </div>
      </div>
    </header>
  );
}
