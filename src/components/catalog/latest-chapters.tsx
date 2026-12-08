import Link from "next/link";
import { formatChapterNumber, routes } from "@/lib/catalog";
import { RelativeTime } from "@/components/social/relative-time";

export interface LatestItem {
  slug: string;
  seriesTitle: string;
  cover: string;
  number: number;
  title: string;
  publishAt: number;
}

export function LatestChapters({ items }: { items: LatestItem[] }) {
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="latest-heading" className="mb-8">
      <h2 id="latest-heading" className="mb-3 text-lg font-semibold text-neutral-900 dark:text-neutral-100">
        Son güncellenenler
      </h2>
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((c) => (
          <li key={`${c.slug}-${c.number}`}>
            <Link
              href={routes.read(c.slug, c.number, 1)}
              className="group flex items-center gap-3 rounded-lg border border-neutral-200 p-2 hover:bg-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:border-neutral-800 dark:hover:bg-neutral-900 dark:focus-visible:ring-neutral-100"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={c.cover}
                alt=""
                width={48}
                height={72}
                loading="lazy"
                className="h-[72px] w-12 shrink-0 rounded bg-neutral-200 object-cover dark:bg-neutral-800"
              />
              <span className="min-w-0">
                <span className="block truncate font-medium text-neutral-900 group-hover:underline dark:text-neutral-100">
                  {c.seriesTitle}
                </span>
                <span className="block truncate text-sm text-neutral-600 dark:text-neutral-400">
                  Bölüm {formatChapterNumber(c.number)}
                  {c.title ? ` — ${c.title}` : ""}
                </span>
                <span className="block text-xs text-neutral-500 dark:text-neutral-400">
                  <RelativeTime at={c.publishAt} />
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
