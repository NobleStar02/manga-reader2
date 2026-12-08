import type { Metadata } from "next";
import { getAllGenres } from "@/lib/catalog";
import { ContinueReading } from "@/components/catalog/continue-reading";
import { SeriesBrowser } from "@/components/catalog/series-browser";

export const metadata: Metadata = {
  title: "Seriler",
};

export default function HomePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <ContinueReading />
      <h1 className="mb-4 text-2xl font-bold text-neutral-900 dark:text-neutral-100">Seriler</h1>
      <SeriesBrowser genres={getAllGenres()} />
    </div>
  );
}
