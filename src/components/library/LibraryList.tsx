"use client";

import Link from "next/link";
import { useMemo, useSyncExternalStore } from "react";
import { routes } from "@/lib/catalog";
import type { LibrarySeries } from "./LibraryItem";
import LibraryItem from "./LibraryItem";
import {
  clearProgress,
  getServerSnapshot,
  getSnapshot,
  parseProgress,
  removeProgress,
  subscribe,
} from "./progress-store";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500";

export default function LibraryList({ index }: { index: LibrarySeries[] }) {
  // Sunucuda ve hidrasyonda null döner; yalnızca monte edildikten sonra veri okunur.
  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const entries = useMemo(() => {
    if (raw === null) return null;
    return Object.values(parseProgress(raw))
      .flatMap((p) => {
        const series = p && typeof p.slug === "string" ? index.find((s) => s.slug === p.slug) : undefined;
        return series ? [{ series, progress: p }] : [];
      })
      .sort((a, b) => (b.progress.updatedAt ?? 0) - (a.progress.updatedAt ?? 0));
  }, [raw, index]);

  return (
    <section aria-labelledby="library-title">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 id="library-title" className="text-2xl font-bold">
          Kütüphanem
        </h1>
        {entries && entries.length > 0 && (
          <button
            type="button"
            onClick={() => {
              if (confirm("Tüm okuma ilerlemesi silinsin mi?")) clearProgress();
            }}
            className={`rounded-md px-3 py-1.5 text-sm text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950 ${focusRing}`}
          >
            Tümünü temizle
          </button>
        )}
      </div>

      {entries === null ? (
        <p className="text-sm text-stone-500" aria-live="polite">
          Yükleniyor…
        </p>
      ) : entries.length === 0 ? (
        <div className="rounded-lg border border-dashed border-stone-300 p-10 text-center dark:border-stone-700">
          <p className="mb-4 text-stone-600 dark:text-stone-400">
            Henüz okumaya başladığınız bir seri yok.
          </p>
          <Link
            href={routes.home()}
            className={`inline-block rounded-md bg-amber-500 px-4 py-2 text-sm font-medium text-stone-950 hover:bg-amber-400 ${focusRing}`}
          >
            Serilere göz at
          </Link>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {entries.map(({ series, progress }) => (
            <LibraryItem
              key={series.slug}
              series={series}
              progress={progress}
              onRemove={removeProgress}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
