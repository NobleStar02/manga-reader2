import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { formatChapterNumber, routes } from "@/lib/catalog";
import { can } from "@/lib/session";
import {
  adjacentChapters,
  getChapterPages,
  getSeriesBySlug,
  getUserDefaultDirection,
  getViewerSession,
  requestNow,
  incrementChapterViews,
  listPublishedChapterParams,
  visibleChapters,
  type ChapterInfo,
  type SeriesDetail,
} from "@/lib/queries";
import { Reader } from "@/components/reader/Reader";
import { ReaderFallback } from "@/components/reader/ReaderFallback";
import { CommentsFallback, CommentsSection } from "@/components/social/comments-section";

type Params = Promise<{ slug: string; chapter: string }>;
type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export async function generateStaticParams() {
  const list = await listPublishedChapterParams();
  // Cache Components en az bir parametre ister; hiç bölüm yoksa yer tutucu (sayfada notFound olur).
  return list.length ? list : [{ slug: "__yok__", chapter: "0" }];
}

/** URL'deki bölüm numarası (ondalık olabilir: 2.5) → seri + bölüm (görünürlük kontrolü ayrıca yapılır). */
async function resolve(slug: string, chapterParam: string) {
  if (!/^\d+(\.\d+)?$/.test(chapterParam)) return null;
  const series = await getSeriesBySlug(slug);
  const n = Number(chapterParam);
  const chapter = series?.chapters.find((c) => c.number === n);
  if (!series || !chapter) return null;
  return { series, chapter };
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug, chapter } = await params;
  const found = await resolve(slug, chapter);
  if (!found || !found.series.published) return { title: "Bölüm bulunamadı" };
  const num = formatChapterNumber(found.chapter.number);
  return {
    title: `${found.series.title} – Bölüm ${num}${found.chapter.title ? `: ${found.chapter.title}` : ""}`,
    description: found.series.description,
  };
}

export default async function ReadPage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { slug, chapter } = await params;
  const found = await resolve(slug, chapter);
  if (!found) notFound();

  // Oturum, yayın zamanı ve searchParams istek zamanı verisidir; Suspense içinde okunur ki kabuk statik kalsın.
  return (
    <Suspense fallback={<ReaderFallback title={found.series.published ? found.series.title : "Yükleniyor"} />}>
      <ReaderGate series={found.series} chapter={found.chapter} searchParams={searchParams} />
    </Suspense>
  );
}

async function ReaderGate({
  series,
  chapter,
  searchParams,
}: {
  series: SeriesDetail;
  chapter: ChapterInfo;
  searchParams: SearchParams;
}) {
  const now = await requestNow();
  const session = await getViewerSession();
  const staff = can(session?.user.role, "content.manage");
  const scheduled = chapter.publishAt > now;
  if ((!series.published || scheduled) && !staff) notFound();

  const visible = visibleChapters(series, now, staff);
  const { prev, next } = adjacentChapters(visible, chapter.id);
  const [pages, userDirection, sp] = await Promise.all([
    getChapterPages(series.slug, chapter.id),
    session ? getUserDefaultDirection(session.user.id) : null,
    searchParams,
    incrementChapterViews(chapter.id),
  ]);

  const raw = Array.isArray(sp.page) ? sp.page[0] : sp.page;
  const n = Number.parseInt(raw ?? "1", 10);
  const initialPage = Number.isFinite(n) ? Math.min(Math.max(n, 1), Math.max(pages.length, 1)) : 1;

  const notice = [
    !series.published && "Taslak önizleme: bu seri yayınlanmadı.",
    scheduled && `Zamanlanmış bölüm: ${new Date(chapter.publishAt).toLocaleString("tr", { timeZone: "Europe/Istanbul" })} tarihinde yayınlanacak.`,
  ]
    .filter(Boolean)
    .join(" ");

  const ref = (c: ChapterInfo) => ({ number: c.number, title: c.title, scheduled: c.publishAt > now });
  const returnTo = `/read/${series.slug}/${chapter.number}`;

  if (pages.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 bg-neutral-950 px-4 py-16 text-center text-neutral-300">
        {notice && <p className="text-sm text-amber-400">{notice}</p>}
        <h1 className="text-lg font-semibold">
          {series.title} – Bölüm {formatChapterNumber(chapter.number)}
        </h1>
        <p>Bu bölümde henüz sayfa yok.</p>
        <Link href={routes.series(series.slug)} className="text-sky-400 underline">
          Seri sayfasına dön
        </Link>
      </div>
    );
  }

  return (
    <Reader
      key={`${series.slug}-${chapter.number}`}
      series={{ id: series.id, slug: series.slug, title: series.title }}
      chapter={{ id: chapter.id, number: chapter.number, title: chapter.title }}
      chapters={visible.map(ref)}
      pages={pages}
      prev={prev && ref(prev)}
      next={next && ref(next)}
      initialPage={initialPage}
      defaultDirection={userDirection ?? series.direction}
      loggedIn={!!session}
      notice={notice || undefined}
    >
      <Suspense fallback={<CommentsFallback />}>
        <CommentsSection seriesId={series.id} chapterId={chapter.id} returnTo={returnTo} />
      </Suspense>
    </Reader>
  );
}
