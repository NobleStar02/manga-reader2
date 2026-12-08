"use client";

import Link from "next/link";
import { routes } from "@/lib/catalog";
import { useProgress } from "./use-progress";

export function ResumeButton({ slug, className }: { slug: string; className?: string }) {
  const progress = useProgress();
  const p = progress?.[slug];
  if (!p) return null;
  return (
    <Link href={routes.read(slug, p.chapter, p.page)} className={className}>
      Devam et: Bölüm {p.chapter}, sayfa {p.page}
    </Link>
  );
}
