import type { Metadata } from "next";
import { Suspense } from "react";
import { dispatchDueChapterNotifications } from "@/lib/notify";
import { getContinueReading, getViewerSession, requestNow, getGenres, getLatestChapters, getPublishedSeries } from "@/lib/queries";
import { GuestContinueReading } from "@/components/catalog/continue-reading";
import { ContinueReadingView } from "@/components/catalog/continue-reading-view";
import { GuestProgressMerger } from "@/components/catalog/guest-progress-merger";
import { LatestChapters } from "@/components/catalog/latest-chapters";
import { SeriesBrowser } from "@/components/catalog/series-browser";

export const metadata: Metadata = {
  title: "Seriler",
};

const heading = "mb-4 text-2xl font-bold text-neutral-900 dark:text-neutral-100";

export default function HomePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <Suspense
        fallback={
          <>
            <h1 className={heading}>Seriler</h1>
            <p role="status" className="text-neutral-600 dark:text-neutral-400">
              Yükleniyor…
            </p>
          </>
        }
      >
        <HomeContent />
      </Suspense>
    </div>
  );
}

async function HomeContent() {
  // Yayın zamanı (publishAt <= şimdi) istek anına göre değerlendirilir.
  const now = await requestNow();
  // Zamanı gelmiş bölümlerin takipçi bildirimleri (tekrar çağrılması güvenli, önbellek dışında).
  await dispatchDueChapterNotifications().catch((e) => console.error("Bildirim dağıtımı başarısız:", e));

  const [session, series, genres, latest] = await Promise.all([
    getViewerSession(),
    getPublishedSeries(now),
    getGenres(),
    getLatestChapters(now, 9),
  ]);

  return (
    <>
      {session ? (
        <>
          <GuestProgressMerger refresh />
          <ContinueReadingView items={await getContinueReading(session.user.id, now)} />
        </>
      ) : (
        <GuestContinueReading index={series.map((s) => ({ slug: s.slug, title: s.title, cover: s.cover }))} />
      )}
      <LatestChapters items={latest} />
      <h1 className={heading}>Seriler</h1>
      <SeriesBrowser series={series} genres={genres} />
    </>
  );
}
