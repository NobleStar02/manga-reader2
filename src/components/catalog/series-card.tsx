import Link from "next/link";
import { routes, type SeriesSummary } from "@/lib/catalog";
import { StatusBadge } from "./status-badge";

export function SeriesCard({ series }: { series: SeriesSummary }) {
  return (
    <li>
      <Link
        href={routes.series(series.slug)}
        className="group block rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-neutral-100 dark:focus-visible:ring-offset-neutral-950"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={series.cover}
          alt={`${series.title} kapak görseli`}
          width={600}
          height={900}
          loading="lazy"
          className="aspect-[2/3] w-full rounded-lg bg-neutral-200 object-cover shadow-sm transition group-hover:opacity-90 dark:bg-neutral-800"
        />
        <h2 className="mt-2 line-clamp-2 font-semibold text-neutral-900 group-hover:underline dark:text-neutral-100">
          {series.title}
        </h2>
      </Link>
      <p className="mt-0.5 text-sm text-neutral-600 dark:text-neutral-400">{series.genres.map((g) => g.name).join(", ")}</p>
      <div className="mt-1 flex flex-wrap items-center gap-2">
        <StatusBadge status={series.status} />
        <span className="text-xs text-neutral-600 dark:text-neutral-400">
          {series.chapterCount} bölüm
          {series.ratingAvg != null && (
            <>
              {" · "}
              <span aria-label={`Puan ${series.ratingAvg} / 5`}>★ {series.ratingAvg.toLocaleString("tr")}</span>
            </>
          )}
        </span>
      </div>
    </li>
  );
}
