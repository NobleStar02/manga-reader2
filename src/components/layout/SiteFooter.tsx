"use client";

import { usePathname } from "next/navigation";
import { hidesSiteChrome } from "./paths";

export default function SiteFooter() {
  const pathname = usePathname();
  if (hidesSiteChrome(pathname)) return null;

  return (
    <footer className="border-t border-stone-200 py-4 text-center text-xs text-stone-500 dark:border-stone-800 dark:text-stone-400">
      Örnek içerik telifsizdir ve yalnızca deneme amaçlıdır.
    </footer>
  );
}
