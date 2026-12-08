"use client";

import { useEffect, useRef } from "react";
import type { ReaderPage } from "./types";

export function VerticalView({
  pages,
  initialPage,
  chapterNumber,
  onVisiblePage,
}: {
  pages: ReaderPage[];
  initialPage: number;
  chapterNumber: number;
  onVisiblePage: (page: number) => void;
}) {
  const refs = useRef<(HTMLElement | null)[]>([]);
  const initial = useRef(initialPage);

  // Açılışta kalınan sayfaya kaydır.
  useEffect(() => {
    const el = refs.current[initial.current - 1];
    if (el && initial.current > 1) el.scrollIntoView({ block: "start", behavior: "instant" });
  }, []);

  // Görünür sayfayı izle: ekranın ortasından geçen sayfa güncel sayılır.
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) onVisiblePage(Number((e.target as HTMLElement).dataset.page));
        }
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    for (const el of refs.current) if (el) observer.observe(el);
    return () => observer.disconnect();
  }, [pages, onVisiblePage]);

  return (
    <div className="mx-auto flex max-w-3xl flex-col">
      {pages.map((p, i) => (
        <figure
          key={`${i}-${p.url}`}
          data-page={i + 1}
          ref={(el) => {
            refs.current[i] = el;
          }}
          className="scroll-mt-16"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- sayfa görselleri olduğu gibi sunulur */}
          <img
            src={p.url}
            alt={`Bölüm ${chapterNumber}, sayfa ${i + 1}`}
            width={p.width ?? 800}
            height={p.height ?? 1000}
            decoding="async"
            loading={Math.abs(i + 1 - initialPage) <= 1 ? "eager" : "lazy"}
            className="block h-auto w-full bg-neutral-900"
          />
        </figure>
      ))}
    </div>
  );
}
