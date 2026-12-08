"use client";

import Image from "next/image";
import Link from "next/link";
import { formatChapterNumber, routes, type Progress } from "@/lib/catalog";
import { formatRelative } from "./relative-time";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500";

export interface LibrarySeries {
  slug: string;
  title: string;
  cover: string;
  chapters: { number: number; pageCount: number }[];
}

interface Props {
  series: LibrarySeries;
  progress: Progress;
  onRemove: (slug: string) => void;
}

export default function LibraryItem({ series, progress, onRemove }: Props) {
  const chapter = series.chapters.find((c) => c.number === progress.chapter) ?? series.chapters[0];
  const total = chapter?.pageCount ?? 0;
  const page = Math.min(Math.max(progress.page, 1), Math.max(total, 1));
  const percent = total ? Math.round((page / total) * 100) : 0;
  const date = new Date(progress.updatedAt);

  return (
    <li className="flex gap-4 rounded-lg border border-stone-200 bg-white p-3 dark:border-stone-800 dark:bg-stone-900">
      <Link
        href={routes.series(series.slug)}
        className={`shrink-0 rounded ${focusRing}`}
        aria-label={`${series.title} serisine git`}
      >
        <Image
          src={series.cover}
          alt=""
          width={72}
          height={102}
          unoptimized
          className="h-[102px] w-[72px] rounded object-cover"
        />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <h2 className="truncate font-semibold">
          <Link href={routes.series(series.slug)} className={`rounded hover:underline ${focusRing}`}>
            {series.title}
          </Link>
        </h2>
        <p className="text-sm text-stone-600 dark:text-stone-400">
          Bölüm {formatChapterNumber(chapter?.number ?? progress.chapter)} · Sayfa {page} / {total}
        </p>
        <div
          role="progressbar"
          aria-label={`Bölüm ${chapter?.number ?? progress.chapter} ilerlemesi`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          className="h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800"
        >
          <div className="h-full rounded-full bg-amber-500" style={{ width: `${percent}%` }} />
        </div>
        {Number.isFinite(progress.updatedAt) && progress.updatedAt > 0 && (
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Son okuma:{" "}
            <time dateTime={date.toISOString()} title={date.toLocaleString("tr")}>
              {formatRelative(progress.updatedAt)}
            </time>
          </p>
        )}
        <div className="mt-auto flex flex-wrap gap-2 pt-1">
          <Link
            href={routes.read(series.slug, chapter?.number ?? progress.chapter, page)}
            className={`rounded-md bg-amber-500 px-3 py-1.5 text-sm font-medium text-stone-950 hover:bg-amber-400 ${focusRing}`}
            aria-label={`${series.title} okumaya devam et`}
          >
            Devam et
          </Link>
          <button
            type="button"
            onClick={() => onRemove(series.slug)}
            className={`rounded-md border border-stone-300 px-3 py-1.5 text-sm hover:bg-stone-100 dark:border-stone-700 dark:hover:bg-stone-800 ${focusRing}`}
            aria-label={`${series.title} kütüphaneden kaldır`}
          >
            Kaldır
          </button>
        </div>
      </div>
    </li>
  );
}
