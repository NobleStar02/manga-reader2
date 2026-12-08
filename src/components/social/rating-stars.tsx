"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { removeRating, setRating } from "@/lib/actions/public";

/** 1–5 puan. Kendi puanı vurgulanır; kaldırılabilir. Ortalama sunucudan gelir (puan değişince etiketle tazelenir). */
export function RatingStars({
  seriesId,
  avg,
  count,
  own,
  loggedIn,
  loginHref,
}: {
  seriesId: number;
  avg: number | null;
  count: number;
  own: number | null;
  loggedIn: boolean;
  loginHref: string;
}) {
  const [mine, setMine] = useState<number | null>(own);
  const [hover, setHover] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const shown = hover ?? mine ?? 0;

  const rate = (n: number) =>
    start(async () => {
      setError(null);
      const res = await setRating(seriesId, n);
      if (!res.ok) return setError(res.error);
      setMine(res.rating);
    });

  const clear = () =>
    start(async () => {
      setError(null);
      const res = await removeRating(seriesId);
      if (!res.ok) return setError(res.error);
      setMine(null);
    });

  return (
    <div className="flex flex-col gap-1">
      <p className="text-sm text-neutral-700 dark:text-neutral-300">
        {avg != null ? (
          <>
            <span className="font-semibold text-neutral-900 dark:text-neutral-100">{avg.toLocaleString("tr")}</span> / 5 ·{" "}
            {count} oy
          </>
        ) : (
          "Henüz puan yok"
        )}
      </p>
      {loggedIn ? (
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Puanınız" className="flex" onMouseLeave={() => setHover(null)}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                disabled={pending}
                aria-pressed={mine === n}
                aria-label={`${n} puan ver`}
                onMouseEnter={() => setHover(n)}
                onFocus={() => setHover(n)}
                onBlur={() => setHover(null)}
                onClick={() => rate(n)}
                className={`px-0.5 text-2xl leading-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded disabled:opacity-60 ${
                  n <= shown ? "text-amber-500" : "text-neutral-300 dark:text-neutral-600"
                }`}
              >
                ★
              </button>
            ))}
          </div>
          {mine != null && (
            <>
              <span className="text-xs text-neutral-600 dark:text-neutral-400">Puanınız: {mine}</span>
              <button
                type="button"
                onClick={clear}
                disabled={pending}
                className="text-xs text-neutral-600 underline hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100"
              >
                Puanı kaldır
              </button>
            </>
          )}
        </div>
      ) : (
        <Link href={loginHref} className="text-sm text-neutral-600 underline hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100">
          Puan vermek için giriş yapın
        </Link>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
