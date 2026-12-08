"use client";

import { useEffect, useRef } from "react";
import type { ReaderPage } from "./types";

const SWIPE_MIN = 50; // px

export function PagedView({
  pages,
  page,
  chapterNumber,
  direction,
  onNext,
  onPrev,
}: {
  pages: ReaderPage[];
  page: number; // 1 tabanlı
  chapterNumber: number;
  direction: "rtl" | "ltr";
  onNext: () => void;
  onPrev: () => void;
}) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);

  // Sonraki 2 sayfayı önceden yükle.
  useEffect(() => {
    for (const p of pages.slice(page, page + 2)) {
      const img = new Image();
      img.decoding = "async";
      img.src = p.url;
    }
  }, [pages, page]);

  const current = pages[page - 1] ?? pages[0];
  const rtl = direction === "rtl";
  // Manga (rtl): sol taraf = sonraki sayfa.
  const onLeft = rtl ? onNext : onPrev;
  const onRight = rtl ? onPrev : onNext;
  const leftLabel = rtl ? "Sonraki sayfa" : "Önceki sayfa";
  const rightLabel = rtl ? "Önceki sayfa" : "Sonraki sayfa";

  const tap = (fn: () => void) => () => {
    if (swiped.current) {
      swiped.current = false;
      return;
    }
    fn();
  };

  return (
    <div className="flex justify-center px-2 py-4">
      <div
        className="relative w-full max-w-3xl touch-pan-y select-none"
        onPointerDown={(e) => {
          start.current = { x: e.clientX, y: e.clientY };
          swiped.current = false;
        }}
        onPointerUp={(e) => {
          const s = start.current;
          start.current = null;
          if (!s) return;
          const dx = e.clientX - s.x;
          const dy = e.clientY - s.y;
          if (Math.abs(dx) < SWIPE_MIN || Math.abs(dx) < Math.abs(dy)) return;
          swiped.current = true;
          // Parmağı sağa sürüklemek soldaki sayfayı getirir.
          if (dx > 0) onLeft();
          else onRight();
        }}
        onPointerCancel={() => {
          start.current = null;
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- sayfa görselleri olduğu gibi sunulur */}
        <img
          key={current.url}
          src={current.url}
          alt={`Bölüm ${chapterNumber}, sayfa ${page}`}
          width={current.width ?? 800}
          height={current.height ?? 1000}
          decoding="async"
          fetchPriority="high"
          draggable={false}
          className="mx-auto h-auto max-h-[calc(100dvh-9rem)] w-auto max-w-full bg-neutral-900 object-contain"
        />
        <button
          type="button"
          aria-label={leftLabel}
          onClick={tap(onLeft)}
          className="absolute inset-y-0 left-0 w-1/3 cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sky-400"
        />
        <button
          type="button"
          aria-label={rightLabel}
          onClick={tap(onRight)}
          className="absolute inset-y-0 right-0 w-1/3 cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sky-400"
        />
      </div>
    </div>
  );
}
