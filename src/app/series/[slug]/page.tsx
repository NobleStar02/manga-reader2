import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { formatChapterNumber, routes } from "@/lib/catalog";
import { can } from "@/lib/session";
import {
  getSeriesBySlug,
  getViewerSession,
  requestNow,
  getViewerSeriesState,
  incrementSeriesViews,
  listPublishedSlugs,
  visibleChapters,
  type SeriesDetail,
} from "@/lib/queries";
import { DIRECTION_LABELS } from "@/components/catalog/reading-direction";
import { ResumeButton } from "@/components/catalog/resume-button";
import { StatusBadge } from "@/components/catalog/status-badge";
import { GuestProgressMerger } from "@/components/catalog/guest-progress-merger";
import { FavoriteButton } from "@/components/social/favorite-button";
import { RatingStars } from "@/components/social/rating-stars";
import { CommentsFallback, CommentsSection } from "@/components/social/comments-section";
import { RelativeTime } from "@/components/social/relative-time";

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-neutral-100 dark:focus-visible:ring-offset-neutral-950";
const primaryBtn = `inline-flex items-center rounded-lg bg-neutral-900 px-4 py-2 font-medium text-white hover:bg-neutral-700 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-300 ${focusRing}`;
const secondaryBtn = `inline-flex items-center rounded-lg border border-neutral-300 px-4 py-2 font-medium text-neutral-900 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800 ${focusRing}`;

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const slugs = await listPublishedSlugs();
  // Cache Components en az bir parametre ister; hiç seri yoksa yer tutucu (sayfada notFound olur).
  return slugs.length ? slugs.map((slug) => ({ slug })) : [{ slug: "__yok__" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const series = await getSeriesBySlug(slug);
  if (!series || !series.published) return { title: "Seri bulunamadı" };
  return { title: series.title, description: series.description };
}

export default async function SeriesPage({ params }: Props) {
  const { slug } = await params;
  const series = await getSeriesBySlug(slug);
  if (!series) notFound();

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <nav aria-label="Gezinti" className="mb-4 text-sm">
        <Link href={routes.home()} className={`rounded text-neutral-600 hover:underline dark:text-neutral-400 ${focusRing}`}>
          ← Seriler
        </Link>
      </nav>
      {series.published ? (
        <article>
          <SeriesHeader series={series}>
            <Suspense fallback={<div className="mt-6 h-10" />}>
              <SeriesActions series={series} />
            </Suspense>
          </SeriesHeader>
          <Suspense fallback={<p className="mt-10 text-neutral-600 dark:text-neutral-400">Bölümler yükleniyor…</p>}>
            <SeriesBody series={series} />
          </Suspense>
        </article>
      ) : (
        // Taslak: içerik yalnızca yetkiliye, istek anında (kabuğa sızmaz).
        <Suspense fallback={<p role="status">Yükleniyor…</p>}>
          <DraftGate series={series} />
        </Suspense>
      )}
    </div>
  );
}

async function DraftGate({ series }: { series: SeriesDetail }) {
  const session = await getViewerSession();
  if (!can(session?.user.role, "content.manage")) notFound();
  return (
    <article>
      <p role="note" className="mb-4 rounded-lg border border-amber-400 bg-amber-50 px-4 py-2 text-sm font-medium text-amber-900 dark:border-amber-600 dark:bg-amber-950 dark:text-amber-100">
        Taslak önizleme — bu seri yayınlanmadı, yalnızca yetkililer görebilir.
      </p>
      <SeriesHeader series={series}>
        <SeriesActions series={series} />
      </SeriesHeader>
      <SeriesBody series={series} />
    </article>
  );
}

function SeriesHeader({ series, children }: { series: SeriesDetail; children: React.ReactNode }) {
  const credits = [series.author && `Yazar: ${series.author}`, series.artist && `Çizer: ${series.artist}`].filter(Boolean);
  return (
    <div className="flex flex-col gap-6 sm:flex-row">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={series.cover}
        alt={`${series.title} kapak görseli`}
        width={600}
        height={900}
        className="aspect-[2/3] w-48 shrink-0 self-start rounded-lg bg-neutral-200 object-cover shadow dark:bg-neutral-800 sm:w-60"
      />
      <div className="min-w-0 flex-1">
        <h1 className="text-3xl font-bold text-neutral-900 dark:text-neutral-100">{series.title}</h1>
        {series.altTitles.length > 0 && (
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">{series.altTitles.join(" · ")}</p>
        )}
        {credits.length > 0 && <p className="mt-1 text-neutral-600 dark:text-neutral-400">{credits.join(" · ")}</p>}

        <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          <dt className="text-neutral-500 dark:text-neutral-400">Durum</dt>
          <dd>
            <StatusBadge status={series.status} />
          </dd>
          <dt className="text-neutral-500 dark:text-neutral-400">Türler</dt>
          <dd className="text-neutral-800 dark:text-neutral-200">{series.genres.map((g) => g.name).join(", ") || "—"}</dd>
          <dt className="text-neutral-500 dark:text-neutral-400">Okuma yönü</dt>
          <dd className="text-neutral-800 dark:text-neutral-200">{DIRECTION_LABELS[series.direction]}</dd>
        </dl>

        <p className="mt-4 max-w-prose whitespace-pre-line text-neutral-800 dark:text-neutral-200">{series.description}</p>
        {children}
      </div>
    </div>
  );
}

/** Oturuma bağlı düğmeler: oku/devam et, kütüphane, puan, görüntülenme. */
async function SeriesActions({ series }: { series: SeriesDetail }) {
  const now = await requestNow();
  const session = await getViewerSession();
  const staff = can(session?.user.role, "content.manage");
  const chapters = visibleChapters(series, now, staff);
  const [views, viewer] = await Promise.all([
    incrementSeriesViews(series.id),
    session ? getViewerSeriesState(session.user.id, series.id) : null,
  ]);
  const first = chapters[0];
  const resume = viewer?.progress ? chapters.find((c) => c.id === viewer.progress!.chapterId) : undefined;
  const loginHref = routes.login(routes.series(series.slug));

  return (
    <>
      <p className="mt-3 text-sm text-neutral-600 dark:text-neutral-400">
        {(views ?? series.views).toLocaleString("tr")} görüntülenme
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        {first && (
          <Link href={routes.read(series.slug, first.number, 1)} className={primaryBtn}>
            İlk bölümü oku
          </Link>
        )}
        {session ? (
          <>
            <GuestProgressMerger refresh />
            {resume && viewer?.progress && (
              <Link href={routes.read(series.slug, resume.number, viewer.progress.page)} className={secondaryBtn}>
                Devam et: Bölüm {formatChapterNumber(resume.number)}, sayfa {viewer.progress.page}
              </Link>
            )}
          </>
        ) : (
          <ResumeButton slug={series.slug} chapters={chapters.map((c) => c.number)} className={secondaryBtn} />
        )}
        <FavoriteButton
          seriesId={series.id}
          state={viewer ? { favorite: !!viewer.favorite, notify: viewer.favorite?.notify ?? false } : null}
          loginHref={loginHref}
        />
      </div>
      <div className="mt-4">
        <RatingStars
          seriesId={series.id}
          avg={series.ratingAvg}
          count={series.ratingCount}
          own={viewer?.rating ?? null}
          loggedIn={!!session}
          loginHref={loginHref}
        />
      </div>
    </>
  );
}

/** Bölüm listesi (zamana ve role bağlı) + seri yorumları. */
async function SeriesBody({ series }: { series: SeriesDetail }) {
  const now = await requestNow();
  const session = await getViewerSession();
  const staff = can(session?.user.role, "content.manage");
  const chapters = visibleChapters(series, now, staff);

  return (
    <>
      <section aria-labelledby="chapters-heading" className="mt-10">
        <h2 id="chapters-heading" className="mb-3 text-xl font-semibold text-neutral-900 dark:text-neutral-100">
          Bölümler
        </h2>
        {chapters.length === 0 ? (
          <p className="text-neutral-600 dark:text-neutral-400">Henüz bölüm yok.</p>
        ) : (
          <ol className="divide-y divide-neutral-200 overflow-hidden rounded-lg border border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">
            {chapters.map((c) => {
              const scheduled = c.publishAt > now;
              return (
                <li key={c.id}>
                  <Link
                    href={routes.read(series.slug, c.number, 1)}
                    className={`flex items-center justify-between gap-4 px-4 py-3 hover:bg-neutral-100 dark:hover:bg-neutral-900 ${focusRing} focus-visible:ring-inset focus-visible:ring-offset-0`}
                  >
                    <span className="min-w-0 truncate text-neutral-900 dark:text-neutral-100">
                      <span className="font-medium">Bölüm {formatChapterNumber(c.number)}</span>
                      {c.title && <span className="text-neutral-600 dark:text-neutral-400"> — {c.title}</span>}
                      {scheduled && (
                        <span className="ml-2 rounded-full bg-sky-100 px-2 py-0.5 text-xs font-medium text-sky-900 dark:bg-sky-900/50 dark:text-sky-200">
                          Zamanlanmış: {new Date(c.publishAt).toLocaleString("tr", { timeZone: "Europe/Istanbul" })}
                        </span>
                      )}
                    </span>
                    <span className="shrink-0 text-sm text-neutral-500 dark:text-neutral-400">
                      {c.pageCount} sayfa · <RelativeTime at={c.publishAt} />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        )}
      </section>
      <Suspense fallback={<CommentsFallback />}>
        <CommentsSection seriesId={series.id} chapterId={null} returnTo={routes.series(series.slug)} className="mt-10" />
      </Suspense>
    </>
  );
}
