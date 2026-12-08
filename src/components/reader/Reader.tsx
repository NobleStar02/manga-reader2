"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { routes, type ReadingDirection, type Series } from "@/lib/catalog";
import { ChapterNav } from "./ChapterNav";
import { PagedView } from "./PagedView";
import { ReaderTopBar } from "./ReaderTopBar";
import { VerticalView } from "./VerticalView";
import { saveDirection, saveProgress, useReadingDirection } from "./storage";

export function Reader({
  series,
  chapterNumber,
  initialPage,
}: {
  series: Series;
  chapterNumber: number;
  initialPage: number;
}) {
  const router = useRouter();
  const index = series.chapters.findIndex((c) => c.number === chapterNumber);
  const chapter = series.chapters[index];
  const prev = series.chapters[index - 1];
  const next = series.chapters[index + 1];
  const total = chapter.pages.length;

  const mode = useReadingDirection(series.direction);
  const [page, setPage] = useState(() => Math.min(Math.max(initialPage, 1), total));
  const pageRef = useRef(page);

  // URL (?page=N) ve okuma ilerlemesi her sayfa değişiminde güncellenir.
  // history.replaceState: sunucuya yeni istek atmadan URL'i günceller (Next.js destekler).
  useEffect(() => {
    pageRef.current = page;
    saveProgress(series.slug, chapterNumber, page);
    const url = routes.read(series.slug, chapterNumber, page);
    if (window.location.pathname + window.location.search !== url) {
      window.history.replaceState(window.history.state, "", url);
    }
  }, [series.slug, chapterNumber, page]);

  const goNext = useCallback(() => {
    if (pageRef.current < total) setPage(pageRef.current + 1);
    else if (next) router.push(routes.read(series.slug, next.number));
  }, [total, next, router, series.slug]);

  const goPrev = useCallback(() => {
    if (pageRef.current > 1) setPage(pageRef.current - 1);
  }, []);

  // Klavye: yalnızca sayfalı modda.
  useEffect(() => {
    if (mode === "vertical") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "SELECT" || t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      const rtl = mode === "rtl";
      let action: (() => void) | null = null;
      if (e.key === "ArrowLeft") action = rtl ? goNext : goPrev;
      else if (e.key === "ArrowRight") action = rtl ? goPrev : goNext;
      else if (e.key === "PageDown" || (e.key === " " && !e.shiftKey)) action = goNext;
      else if (e.key === "PageUp" || (e.key === " " && e.shiftKey)) action = goPrev;
      if (action) {
        e.preventDefault();
        action();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mode, goNext, goPrev]);

  const onModeChange = useCallback((m: ReadingDirection) => saveDirection(m), []);

  return (
    <div className="flex flex-1 flex-col bg-neutral-950 text-neutral-200">
      <ReaderTopBar
        series={series}
        chapterNumber={chapterNumber}
        page={page}
        total={total}
        mode={mode}
        onModeChange={onModeChange}
      />
      <main className="flex-1">
        <h1 className="sr-only">
          {series.title} – Bölüm {chapter.number}: {chapter.title}
        </h1>
        {mode === "vertical" ? (
          <VerticalView
            pages={chapter.pages}
            initialPage={page}
            chapterNumber={chapter.number}
            onVisiblePage={setPage}
          />
        ) : (
          <PagedView
            pages={chapter.pages}
            page={page}
            chapterNumber={chapter.number}
            direction={mode}
            onNext={goNext}
            onPrev={goPrev}
          />
        )}
        <ChapterNav series={series} prev={prev} next={next} atEnd={mode === "vertical" || page === total} />
      </main>
    </div>
  );
}
