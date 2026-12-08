import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAllSeries, getSeries, routes } from "@/lib/catalog";
import { DIRECTION_LABELS } from "@/components/catalog/reading-direction";
import { ResumeButton } from "@/components/catalog/resume-button";
import { StatusBadge } from "@/components/catalog/status-badge";

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-neutral-100 dark:focus-visible:ring-offset-neutral-950";
const primaryBtn = `inline-flex items-center rounded-lg bg-neutral-900 px-4 py-2 font-medium text-white hover:bg-neutral-700 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-300 ${focusRing}`;
const secondaryBtn = `inline-flex items-center rounded-lg border border-neutral-300 px-4 py-2 font-medium text-neutral-900 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800 ${focusRing}`;

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return getAllSeries().map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const series = getSeries(slug);
  if (!series) return { title: "Seri bulunamadı" };
  return { title: series.title, description: series.description };
}

export default async function SeriesPage({ params }: Props) {
  const { slug } = await params;
  const series = getSeries(slug);
  if (!series) notFound();

  const first = series.chapters[0];

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <nav aria-label="Gezinti" className="mb-4 text-sm">
        <Link href={routes.home()} className={`rounded text-neutral-600 hover:underline dark:text-neutral-400 ${focusRing}`}>
          ← Seriler
        </Link>
      </nav>

      <article>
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
            <p className="mt-1 text-neutral-600 dark:text-neutral-400">{series.author}</p>

            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
              <dt className="text-neutral-500 dark:text-neutral-400">Durum</dt>
              <dd>
                <StatusBadge status={series.status} />
              </dd>
              <dt className="text-neutral-500 dark:text-neutral-400">Türler</dt>
              <dd className="text-neutral-800 dark:text-neutral-200">{series.genres.join(", ")}</dd>
              <dt className="text-neutral-500 dark:text-neutral-400">Okuma yönü</dt>
              <dd className="text-neutral-800 dark:text-neutral-200">{DIRECTION_LABELS[series.direction]}</dd>
            </dl>

            <p className="mt-4 max-w-prose text-neutral-800 dark:text-neutral-200">{series.description}</p>

            <div className="mt-6 flex flex-wrap gap-3">
              {first && (
                <Link href={routes.read(series.slug, first.number, 1)} className={primaryBtn}>
                  İlk bölümü oku
                </Link>
              )}
              <ResumeButton slug={series.slug} className={secondaryBtn} />
            </div>
          </div>
        </div>

        <section aria-labelledby="chapters-heading" className="mt-10">
          <h2 id="chapters-heading" className="mb-3 text-xl font-semibold text-neutral-900 dark:text-neutral-100">
            Bölümler
          </h2>
          {series.chapters.length === 0 ? (
            <p className="text-neutral-600 dark:text-neutral-400">Henüz bölüm yok.</p>
          ) : (
            <ol className="divide-y divide-neutral-200 overflow-hidden rounded-lg border border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">
              {series.chapters.map((c) => (
                <li key={c.number}>
                  <Link
                    href={routes.read(series.slug, c.number, 1)}
                    className={`flex items-center justify-between gap-4 px-4 py-3 hover:bg-neutral-100 dark:hover:bg-neutral-900 ${focusRing} focus-visible:ring-inset focus-visible:ring-offset-0`}
                  >
                    <span className="min-w-0 truncate text-neutral-900 dark:text-neutral-100">
                      <span className="font-medium">Bölüm {c.number}</span>
                      <span className="text-neutral-600 dark:text-neutral-400"> — {c.title}</span>
                    </span>
                    <span className="shrink-0 text-sm text-neutral-500 dark:text-neutral-400">{c.pages.length} sayfa</span>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </section>
      </article>
    </div>
  );
}
