import Link from "next/link";
import { formatChapterNumber, routes } from "@/lib/catalog";
import type { ReaderChapterRef } from "./types";

const btn =
  "rounded-md border border-neutral-700 px-4 py-2 text-sm text-neutral-100 hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400";

const label = (c: ReaderChapterRef) => c.title || `Bölüm ${formatChapterNumber(c.number)}`;

/** Bölüm sonu: önceki / sonraki bölüm ya da seri sayfasına dönüş. */
export function ChapterNav({
  slug,
  prev,
  next,
  atEnd,
}: {
  slug: string;
  prev?: ReaderChapterRef;
  next?: ReaderChapterRef;
  atEnd: boolean;
}) {
  return (
    <nav aria-label="Bölüm gezintisi" className="mx-auto flex max-w-3xl flex-col items-center gap-3 px-4 py-6 text-center">
      {atEnd && <p className="text-sm text-neutral-400">Bölüm sonu</p>}
      <div className="flex flex-wrap justify-center gap-3">
        {prev && (
          <Link href={routes.read(slug, prev.number)} className={btn}>
            ← Önceki bölüm: {label(prev)}
          </Link>
        )}
        {next ? (
          <Link
            href={routes.read(slug, next.number)}
            className={`${btn} ${atEnd ? "border-sky-500 bg-sky-600 hover:bg-sky-500" : ""}`}
          >
            Sonraki bölüm: {label(next)} →
          </Link>
        ) : (
          <Link href={routes.series(slug)} className={btn}>
            Seri sayfasına dön
          </Link>
        )}
      </div>
    </nav>
  );
}
