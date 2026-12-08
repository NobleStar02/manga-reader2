"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import Avatar from "@/components/account/Avatar";
import { authClient } from "@/lib/auth-client";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500";
const itemCls = `block w-full rounded px-3 py-2 text-left text-sm text-stone-700 hover:bg-stone-100 dark:text-stone-200 dark:hover:bg-stone-800 ${focusRing}`;

export default function UserMenu({
  name,
  email,
  image,
  unread,
  canAdmin,
}: {
  name: string;
  email: string;
  image: string | null;
  unread: number;
  canAdmin: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const router = useRouter();
  const pathname = usePathname();

  // Sayfa değişince menüyü kapat.
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function signOut() {
    setBusy(true);
    try {
      await authClient.signOut();
    } finally {
      setBusy(false);
      setOpen(false);
      router.push("/");
      router.refresh();
    }
  }

  const unreadLabel = unread > 0 ? `Bildirimler, ${unread} okunmamış` : "Bildirimler";

  return (
    <div className="flex items-center gap-1">
      <Link
        href="/hesap/bildirimler"
        aria-label={unreadLabel}
        title={unreadLabel}
        className={`relative inline-flex h-8 w-8 items-center justify-center rounded-md text-stone-600 hover:bg-stone-200 dark:text-stone-300 dark:hover:bg-stone-800 ${focusRing}`}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 min-w-4 rounded-full bg-amber-500 px-1 text-center text-[10px] font-bold leading-4 text-stone-950">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </Link>

      <div ref={rootRef} className="relative">
        <button
          ref={buttonRef}
          type="button"
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={menuId}
          onClick={() => setOpen((o) => !o)}
          className={`inline-flex items-center gap-1.5 rounded-md p-1 text-sm hover:bg-stone-200 dark:hover:bg-stone-800 ${focusRing}`}
        >
          <Avatar name={name} image={image} size={24} />
          <span className="sr-only">Kullanıcı menüsü</span>
          <svg aria-hidden="true" viewBox="0 0 20 20" className="h-3 w-3 text-stone-500" fill="currentColor">
            <path d="M5.3 7.3a1 1 0 0 1 1.4 0L10 10.6l3.3-3.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 0 1 0-1.4z" />
          </svg>
        </button>
        {open && (
          <div
            id={menuId}
            role="menu"
            aria-label="Kullanıcı menüsü"
            className="absolute right-0 z-50 mt-1 w-56 rounded-lg border border-stone-200 bg-white p-1 shadow-lg dark:border-stone-700 dark:bg-stone-900"
          >
            <div className="border-b border-stone-200 px-3 py-2 dark:border-stone-700">
              <p className="truncate text-sm font-medium text-stone-900 dark:text-stone-100">{name}</p>
              <p className="truncate text-xs text-stone-500 dark:text-stone-400">{email}</p>
            </div>
            <div className="py-1">
              <Link role="menuitem" href="/hesap" className={itemCls}>
                Hesabım
              </Link>
              <Link role="menuitem" href="/hesap/kutuphane" className={itemCls}>
                Kütüphanem
              </Link>
              <Link role="menuitem" href="/hesap/bildirimler" className={itemCls}>
                Bildirimler{unread > 0 ? ` (${unread})` : ""}
              </Link>
              {canAdmin && (
                <Link role="menuitem" href="/admin" className={itemCls}>
                  Admin paneli
                </Link>
              )}
            </div>
            <div className="border-t border-stone-200 pt-1 dark:border-stone-700">
              <button role="menuitem" type="button" onClick={signOut} disabled={busy} className={itemCls}>
                {busy ? "Çıkış yapılıyor…" : "Çıkış"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
