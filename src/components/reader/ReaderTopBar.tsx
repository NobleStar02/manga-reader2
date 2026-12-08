"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatChapterNumber, routes, type ReadingDirection } from "@/lib/catalog";
import { chapterLabel, type ReaderChapterRef, type ReaderSeries } from "./types";

const MODES: { value: ReadingDirection; label: string; aria: string }[] = [
  { value: "rtl", label: "Sağdan sola", aria: "Sayfalı mod, sağdan sola (manga)" },
  { value: "ltr", label: "Soldan sağa", aria: "Sayfalı mod, soldan sağa" },
  { value: "vertical", label: "Dikey", aria: "Dikey kaydırma modu (webtoon)" },
];

export function ReaderTopBar({
  series,
  chapters,
  chapterNumber,
  page,
  total,
  mode,
  onModeChange,
}: {
  series: ReaderSeries;
  chapters: ReaderChapterRef[];
  chapterNumber: number;
  page: number;
  total: number;
  mode: ReadingDirection;
  onModeChange: (mode: ReadingDirection) => void;
}) {
  const router = useRouter();

  return (
    <header className="sticky top-0 z-30 border-b border-neutral-800 bg-neutral-950/95 text-neutral-200 backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2">
        <Link
          href={routes.series(series.slug)}
          className="min-w-0 truncate font-semibold hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
        >
          {series.title}
        </Link>

        <label className="flex items-center gap-2 text-sm">
          <span className="sr-only">Bölüm seç</span>
          <select
            value={chapterNumber}
            onChange={(e) => router.push(routes.read(series.slug, Number(e.target.value), 1))}
            className="rounded border border-neutral-700 bg-neutral-900 px-2 py-1 text-neutral-100 focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            {chapters.map((c) => (
              <option key={c.number} value={c.number}>
                {chapterLabel(c, formatChapterNumber)}
                {c.scheduled ? " (zamanlanmış)" : ""}
              </option>
            ))}
          </select>
        </label>

        <div role="group" aria-label="Okuma modu" className="flex overflow-hidden rounded border border-neutral-700 text-xs">
          {MODES.map((m) => (
            <button
              key={m.value}
              type="button"
              aria-label={m.aria}
              aria-pressed={mode === m.value}
              onClick={() => onModeChange(m.value)}
              className={`px-2 py-1 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sky-400 ${
                mode === m.value ? "bg-neutral-100 text-neutral-900" : "bg-neutral-900 hover:bg-neutral-800"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <p className="ml-auto text-sm tabular-nums text-neutral-400" aria-live="polite" aria-atomic="true">
          <span className="sr-only">Sayfa </span>
          {page} / {total}
        </p>
      </div>
    </header>
  );
}
