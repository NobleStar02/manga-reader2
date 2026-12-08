"use client";

import Link from "next/link";
import { getSeries, routes } from "@/lib/catalog";
import { useProgress } from "./use-progress";

export function ContinueReading() {
  const progress = useProgress();
  if (!progress) return null;

  const items = Object.values(progress)
    .filter((p) => p && typeof p.slug === "string" && getSeries(p.slug))
    .sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));

  if (items.length === 0) return null;

  return (
    <section aria-labelledby="continue-heading" className="mb-8">
      <h2 id="continue-heading" className="mb-3 text-lg font-semibold text-neutral-900 dark:text-neutral-100">
        Okumaya devam et
      </h2>
      <ul className="flex gap-4 overflow-x-auto pb-2">
        {items.map((p) => {
          const s = getSeries(p.slug)!;
          return (
            <li key={p.slug} className="w-32 shrink-0 sm:w-36">
              <Link
                href={routes.read(p.slug, p.chapter, p.page)}
                className="group block rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-neutral-100 dark:focus-visible:ring-offset-neutral-950"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={s.cover}
                  alt={`${s.title} kapak görseli`}
                  width={600}
                  height={900}
                  className="aspect-[2/3] w-full rounded-lg bg-neutral-200 object-cover dark:bg-neutral-800"
                />
                <span className="mt-1 block truncate text-sm font-medium text-neutral-900 group-hover:underline dark:text-neutral-100">
                  {s.title}
                </span>
                <span className="block text-xs text-neutral-600 dark:text-neutral-400">
                  Bölüm {p.chapter}, sayfa {p.page}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
