"use client";

import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { hidesSiteChrome } from "./paths";

const KEY = "announcement-dismissed";
const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

function readDismissed(): string | null {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}

/** Duyuru şeridi; kapatılınca bu oturum (sekme) boyunca aynı metin tekrar gösterilmez. */
export default function AnnouncementBanner({ text }: { text: string }) {
  const pathname = usePathname();
  const dismissed = useSyncExternalStore(subscribe, readDismissed, () => null);
  if (!text || dismissed === text || hidesSiteChrome(pathname)) return null;

  function dismiss() {
    try {
      sessionStorage.setItem(KEY, text);
    } catch {
      // yoksay
    }
    listeners.forEach((l) => l());
  }

  return (
    <div role="region" aria-label="Duyuru" className="border-b border-amber-300 bg-amber-100 text-amber-950 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-100">
      <div className="mx-auto flex max-w-6xl items-start gap-3 px-4 py-2 text-sm">
        <p className="flex-1 whitespace-pre-line">{text}</p>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Duyuruyu kapat"
          className="rounded px-1.5 text-lg leading-none hover:bg-amber-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 dark:hover:bg-amber-900"
        >
          ×
        </button>
      </div>
    </div>
  );
}
