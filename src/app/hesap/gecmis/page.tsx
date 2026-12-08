import { desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { chapterLabel, formatDateTime, readHref, seriesHref } from "@/components/account/format";
import HistoryList from "@/components/account/HistoryList";
import PageHeader, { EmptyState } from "@/components/account/PageHeader";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Okuma geçmişi" };

export default async function HistoryPage() {
  const s = await requireUser("/hesap/gecmis");
  const { readHistory, chapter, series } = schema;
  const rows = await db
    .select({
      chapterId: chapter.id,
      number: chapter.number,
      chapterTitle: chapter.title,
      slug: series.slug,
      seriesTitle: series.title,
      completed: readHistory.completed,
      readAt: readHistory.readAt,
    })
    .from(readHistory)
    .innerJoin(chapter, eq(chapter.id, readHistory.chapterId))
    .innerJoin(series, eq(series.id, chapter.seriesId))
    .where(eq(readHistory.userId, s.user.id))
    .orderBy(desc(readHistory.readAt))
    .limit(300);

  return (
    <>
      <PageHeader title="Okuma geçmişi" description="Okuduğunuz bölümler, en yeniden eskiye." />
      {rows.length === 0 ? (
        <EmptyState>Okuma geçmişiniz boş.</EmptyState>
      ) : (
        <HistoryList
          items={rows.map((r) => ({
            chapterId: r.chapterId,
            seriesTitle: r.seriesTitle,
            seriesHref: seriesHref(r.slug),
            chapterLabel: chapterLabel(r.number, r.chapterTitle),
            readHref: readHref(r.slug, r.number),
            completed: r.completed,
            readAt: formatDateTime(r.readAt),
          }))}
        />
      )}
    </>
  );
}
