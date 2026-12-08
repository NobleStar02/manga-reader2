"use client";

import { useId, useMemo, useState } from "react";
import {
  filterSeries,
  SERIES_STATUSES,
  SORT_LABELS,
  STATUS_LABELS,
  type GenreRef,
  type SeriesStatus,
  type SeriesSummary,
  type SortKey,
} from "@/lib/catalog";
import { SeriesCard } from "./series-card";

const chipBase =
  "rounded-full border px-3 py-1 text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-neutral-100 dark:focus-visible:ring-offset-neutral-950";
const chipOn =
  "border-neutral-900 bg-neutral-900 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-900";
const chipOff =
  "border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800";
const selectCls =
  "rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:focus-visible:ring-neutral-100";

export function SeriesBrowser({ series, genres }: { series: SeriesSummary[]; genres: GenreRef[] }) {
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState<string | undefined>(undefined);
  const [status, setStatus] = useState<SeriesStatus | "">("");
  const [sort, setSort] = useState<SortKey>("guncel");
  const inputId = useId();
  const statusId = useId();
  const sortId = useId();
  const results = useMemo(
    () => filterSeries(series, { query, genre, status: status || undefined, sort }),
    [series, query, genre, status, sort],
  );

  return (
    <section aria-label="Seri listesi">
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <label htmlFor={inputId} className="sr-only">
            Seri ara
          </label>
          <input
            id={inputId}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Başlık, yazar veya açıklamada ara…"
            className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-neutral-900 placeholder:text-neutral-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:placeholder:text-neutral-400 dark:focus-visible:ring-neutral-100 sm:max-w-md"
          />
          <div className="flex gap-2">
            <label htmlFor={statusId} className="sr-only">
              Duruma göre filtrele
            </label>
            <select id={statusId} value={status} onChange={(e) => setStatus(e.target.value as SeriesStatus | "")} className={selectCls}>
              <option value="">Tüm durumlar</option>
              {SERIES_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>
            <label htmlFor={sortId} className="sr-only">
              Sırala
            </label>
            <select id={sortId} value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className={selectCls}>
              {(Object.keys(SORT_LABELS) as SortKey[]).map((k) => (
                <option key={k} value={k}>
                  {SORT_LABELS[k]}
                </option>
              ))}
            </select>
          </div>
        </div>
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
              key={g.slug}
              type="button"
              aria-pressed={genre === g.slug}
              onClick={() => setGenre(genre === g.slug ? undefined : g.slug)}
              className={`${chipBase} ${genre === g.slug ? chipOn : chipOff}`}
            >
              {g.name}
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
