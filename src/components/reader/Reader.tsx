"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { formatChapterNumber, routes, type ReadingDirection } from "@/lib/catalog";
import { saveProgress as saveProgressAction } from "@/lib/actions/public";
import { GuestProgressMerger } from "@/components/catalog/guest-progress-merger";
import { ChapterNav } from "./ChapterNav";
import { PagedView } from "./PagedView";
import { ReaderTopBar } from "./ReaderTopBar";
import { VerticalView } from "./VerticalView";
import { saveDirection, saveProgress as saveLocalProgress, useReadingDirection } from "./storage";
import type { ReaderChapterRef, ReaderPage, ReaderSeries } from "./types";

const SAVE_DELAY = 1000; // ms

export function Reader({
  series,
  chapter,
  chapters,
  pages,
  prev,
  next,
  initialPage,
  defaultDirection,
  loggedIn,
  notice,
  children,
}: {
  series: ReaderSeries;
  chapter: { id: number; number: number; title: string };
  chapters: ReaderChapterRef[];
  pages: ReaderPage[];
  prev?: ReaderChapterRef;
  next?: ReaderChapterRef;
  initialPage: number;
  /** Yerel tercih yoksa kullanılacak yön: kullanıcı ayarı > seri varsayılanı (sunucuda çözülür). */
  defaultDirection: ReadingDirection;
  loggedIn: boolean;
  /** Yetkili önizleme notu (taslak / zamanlanmış). */
  notice?: string;
  /** Bölüm sonunda gösterilecek içerik (yorumlar). */
  children?: ReactNode;
}) {
  const router = useRouter();
  const total = pages.length;

  const mode = useReadingDirection(defaultDirection);
  const [page, setPage] = useState(() => Math.min(Math.max(initialPage, 1), total));
  const pageRef = useRef(page);

  // Girişli kullanıcı: ilerleme sunucuya ~1 sn gecikmeyle (debounce) yazılır; ayrılırken bekleyen kayıt gönderilir.
  const pending = useRef<{ timer: ReturnType<typeof setTimeout>; page: number } | null>(null);
  const flush = useCallback(() => {
    const p = pending.current;
    if (!p) return;
    clearTimeout(p.timer);
    pending.current = null;
    saveProgressAction(series.id, chapter.id, p.page).catch(() => {
      /* ağ hatası: bir sonraki sayfa değişiminde yeniden yazılır */
    });
  }, [series.id, chapter.id]);

  useEffect(() => {
    if (!loggedIn) return;
    const onHide = () => flush();
    window.addEventListener("pagehide", onHide);
    return () => {
      window.removeEventListener("pagehide", onHide);
      flush();
    };
  }, [loggedIn, flush]);

  // URL (?page=N) ve okuma ilerlemesi her sayfa değişiminde güncellenir.
  // history.replaceState: sunucuya yeni istek atmadan URL'i günceller (Next.js destekler).
  useEffect(() => {
    pageRef.current = page;
    if (loggedIn) {
      if (pending.current) clearTimeout(pending.current.timer);
      pending.current = { page, timer: setTimeout(flush, SAVE_DELAY) };
    } else {
      saveLocalProgress(series.slug, chapter.number, page);
    }
    const url = routes.read(series.slug, chapter.number, page);
    if (window.location.pathname + window.location.search !== url) {
      window.history.replaceState(window.history.state, "", url);
    }
  }, [series.slug, chapter.number, page, loggedIn, flush]);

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
  const atEnd = mode === "vertical" || page === total;

  return (
    <div className="flex flex-1 flex-col bg-neutral-950 text-neutral-200">
      {loggedIn && <GuestProgressMerger />}
      <ReaderTopBar
        series={series}
        chapters={chapters}
        chapterNumber={chapter.number}
        page={page}
        total={total}
        mode={mode}
        onModeChange={onModeChange}
      />
      {notice && (
        <p role="note" className="bg-amber-500 px-4 py-1.5 text-center text-sm font-medium text-neutral-950">
          {notice}
        </p>
      )}
      <main className="flex-1">
        <h1 className="sr-only">
          {series.title} – Bölüm {formatChapterNumber(chapter.number)}
          {chapter.title ? `: ${chapter.title}` : ""}
        </h1>
        {mode === "vertical" ? (
          <VerticalView pages={pages} initialPage={page} chapterNumber={chapter.number} onVisiblePage={setPage} />
        ) : (
          <PagedView
            pages={pages}
            page={page}
            chapterNumber={chapter.number}
            direction={mode}
            onNext={goNext}
            onPrev={goPrev}
          />
        )}
        <ChapterNav slug={series.slug} prev={prev} next={next} atEnd={atEnd} />
        {children && (
          <div className="mx-auto max-w-3xl px-4 pb-10">
            <div className="rounded-lg bg-white p-4 text-neutral-900 dark:bg-neutral-900 dark:text-neutral-100 sm:p-6">
              {children}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
