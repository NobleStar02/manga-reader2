"use client";

import { ContinueReadingView } from "./continue-reading-view";
import { useProgress } from "./use-progress";

/** Misafir: ilerleme localStorage'dan okunur; seri bilgisi sunucudan gelen dizinden. */
export function GuestContinueReading({ index }: { index: { slug: string; title: string; cover: string }[] }) {
  const progress = useProgress();
  if (!progress) return null;

  const items = Object.values(progress)
    .filter((p) => p && typeof p.slug === "string")
    .sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0))
    .flatMap((p) => {
      const s = index.find((x) => x.slug === p.slug);
      return s ? [{ slug: s.slug, title: s.title, cover: s.cover, chapter: p.chapter, page: p.page }] : [];
    });

  return <ContinueReadingView items={items} />;
}
