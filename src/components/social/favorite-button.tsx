"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { setFavoriteNotify, toggleFavorite } from "@/lib/actions/public";

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-neutral-100 dark:focus-visible:ring-offset-neutral-950";
const btn = `inline-flex items-center gap-2 rounded-lg border px-4 py-2 font-medium disabled:opacity-60 ${focusRing}`;
const off = "border-neutral-300 text-neutral-900 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800";
const on = "border-amber-500 bg-amber-50 text-amber-900 hover:bg-amber-100 dark:border-amber-500 dark:bg-amber-950 dark:text-amber-100 dark:hover:bg-amber-900";

/** Kütüphaneye ekle/çıkar + yeni bölüm bildirimi zili. `state` null ise misafir. */
export function FavoriteButton({
  seriesId,
  state,
  loginHref,
}: {
  seriesId: number;
  state: { favorite: boolean; notify: boolean } | null;
  loginHref: string;
}) {
  const [fav, setFav] = useState(state?.favorite ?? false);
  const [bell, setBell] = useState(state?.notify ?? false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (!state) {
    return (
      <Link href={loginHref} className={`${btn} ${off}`}>
        <span aria-hidden="true">☆</span> Kütüphaneye ekle
      </Link>
    );
  }

  const onToggle = () =>
    start(async () => {
      setError(null);
      const res = await toggleFavorite(seriesId);
      if (!res.ok) return setError(res.error);
      setFav(res.favorite);
      setBell(res.notify);
    });

  const onBell = () =>
    start(async () => {
      setError(null);
      const res = await setFavoriteNotify(seriesId, !bell);
      if (!res.ok) return setError(res.error);
      setBell(res.notify);
    });

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" onClick={onToggle} disabled={pending} aria-pressed={fav} className={`${btn} ${fav ? on : off}`}>
        <span aria-hidden="true">{fav ? "★" : "☆"}</span>
        {fav ? "Kütüphanede" : "Kütüphaneye ekle"}
      </button>
      {fav && (
        <button
          type="button"
          onClick={onBell}
          disabled={pending}
          aria-pressed={bell}
          title={bell ? "Yeni bölüm bildirimlerini kapat" : "Yeni bölüm bildirimlerini aç"}
          className={`${btn} ${bell ? on : off}`}
        >
          <BellIcon off={!bell} />
          <span className="sr-only sm:not-sr-only">{bell ? "Bildirimler açık" : "Bildirimler kapalı"}</span>
        </button>
      )}
      {error && (
        <p role="alert" className="w-full text-sm text-red-700 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}

function BellIcon({ off }: { off: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
      {off && <path d="M3 3l18 18" />}
    </svg>
  );
}
