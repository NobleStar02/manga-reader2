"use client";

import { useId, useMemo, useState } from "react";
import { searchSeries } from "@/lib/catalog";
import { SeriesCard } from "./series-card";

const chipBase =
  "rounded-full border px-3 py-1 text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-neutral-100 dark:focus-visible:ring-offset-neutral-950";
const chipOn =
  "border-neutral-900 bg-neutral-900 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-900";
const chipOff =
  "border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800";

export function SeriesBrowser({ genres }: { genres: string[] }) {
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState<string | undefined>(undefined);
  const inputId = useId();
  const results = useMemo(() => searchSeries(query, genre), [query, genre]);

  return (
    <section aria-label="Seri listesi">
      <div className="flex flex-col gap-3">
        <label htmlFor={inputId} className="sr-only">
          Seri ara
        </label>
        <input
          id={inputId}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Başlık veya açıklamada ara…"
          className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-neutral-900 placeholder:text-neutral-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:placeholder:text-neutral-400 dark:focus-visible:ring-neutral-100 sm:max-w-md"
        />
        <div role="group" aria-label="Türe göre filtrele" className="flex flex-wrap gap-2">
          <button
            type="button"
            aria-pressed={genre === undefined}
            onClick={() => setGenre(undefined)}
            className={`${chipBase} ${genre === undefined ? chipOn : chipOff}`}
          >
            Tümü
          </button>
          {genres.map((g) => (
            <button
              key={g}
              type="button"
              aria-pressed={genre === g}
              onClick={() => setGenre(genre === g ? undefined : g)}
              className={`${chipBase} ${genre === g ? chipOn : chipOff}`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {results.length} seri bulundu
      </p>

      {results.length === 0 ? (
        <p className="mt-10 text-center text-neutral-600 dark:text-neutral-400">Sonuç bulunamadı</p>
      ) : (
        <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {results.map((s) => (
            <SeriesCard key={s.slug} series={s} />
          ))}
        </ul>
      )}
    </section>
  );
}
