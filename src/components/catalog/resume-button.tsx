"use client";

import Link from "next/link";
import { formatChapterNumber, routes } from "@/lib/catalog";
import { useProgress } from "./use-progress";

/** Misafir: localStorage'daki ilerlemeye göre "Devam et" bağlantısı. */
export function ResumeButton({ slug, chapters, className }: { slug: string; chapters: number[]; className?: string }) {
  const progress = useProgress();
  const p = progress?.[slug];
  if (!p || !chapters.includes(p.chapter)) return null;
  return (
    <Link href={routes.read(slug, p.chapter, p.page)} className={className}>
      Devam et: Bölüm {formatChapterNumber(p.chapter)}, sayfa {p.page}
    </Link>
  );
}
