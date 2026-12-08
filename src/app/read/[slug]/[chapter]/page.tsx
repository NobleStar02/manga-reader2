import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getAllSeries, getChapter, getSeries, type Chapter, type Series } from "@/lib/catalog";
import { Reader } from "@/components/reader/Reader";
import { ReaderFallback } from "@/components/reader/ReaderFallback";

type Params = Promise<{ slug: string; chapter: string }>;
type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export async function generateStaticParams() {
  return getAllSeries().flatMap((s) =>
    s.chapters.map((c) => ({ slug: s.slug, chapter: String(c.number) })),
  );
}

function resolve(slug: string, chapterParam: string) {
  if (!/^\d+$/.test(chapterParam)) return null;
  const series = getSeries(slug);
  const chapter = getChapter(slug, Number(chapterParam));
  if (!series || !chapter) return null;
  return { series, chapter };
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug, chapter } = await params;
  const found = resolve(slug, chapter);
  if (!found) return { title: "Bölüm bulunamadı" };
  return {
    title: `${found.series.title} – Bölüm ${found.chapter.number}: ${found.chapter.title}`,
    description: found.series.description,
  };
}

export default async function ReadPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const { slug, chapter } = await params;
  const found = resolve(slug, chapter);
  if (!found) notFound();

  // searchParams istek zamanı verisidir; Suspense içinde okunur ki kabuk statik kalsın.
  return (
    <Suspense fallback={<ReaderFallback title={found.series.title} />}>
      <ReaderWithPage series={found.series} chapter={found.chapter} searchParams={searchParams} />
    </Suspense>
  );
}

async function ReaderWithPage({
  series,
  chapter,
  searchParams,
}: {
  series: Series;
  chapter: Chapter;
  searchParams: SearchParams;
}) {
  const sp = await searchParams;
  const raw = Array.isArray(sp.page) ? sp.page[0] : sp.page;
  const n = Number.parseInt(raw ?? "1", 10);
  const initialPage = Number.isFinite(n) ? Math.min(Math.max(n, 1), chapter.pages.length) : 1;

  return (
    <Reader
      key={`${series.slug}-${chapter.number}`}
      series={series}
      chapterNumber={chapter.number}
      initialPage={initialPage}
    />
  );
}
