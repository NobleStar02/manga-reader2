import { and, desc, eq, ne } from "drizzle-orm";
import type { Metadata } from "next";
import CommentList from "@/components/account/CommentList";
import { chapterLabel, formatDateTime, readHref, seriesHref } from "@/components/account/format";
import PageHeader, { EmptyState } from "@/components/account/PageHeader";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Yorumlarım" };

export default async function MyCommentsPage() {
  const s = await requireUser("/hesap/yorumlar");
  const { comment, series, chapter } = schema;
  const rows = await db
    .select({
      id: comment.id,
      body: comment.body,
      spoiler: comment.spoiler,
      status: comment.status,
      parentId: comment.parentId,
      createdAt: comment.createdAt,
      editedAt: comment.editedAt,
      slug: series.slug,
      seriesTitle: series.title,
      chapterNumber: chapter.number,
    })
    .from(comment)
    .innerJoin(series, eq(series.id, comment.seriesId))
    .leftJoin(chapter, eq(chapter.id, comment.chapterId))
    .where(and(eq(comment.userId, s.user.id), ne(comment.status, "deleted")))
    .orderBy(desc(comment.createdAt))
    .limit(200);

  return (
    <>
      <PageHeader title="Yorumlarım" description="Yazdığınız yorumlar ve yanıtlar." />
      {rows.length === 0 ? (
        <EmptyState>Henüz yorum yazmadınız.</EmptyState>
      ) : (
        <CommentList
          items={rows.map((r) => ({
            id: r.id,
            body: r.body,
            spoiler: r.spoiler,
            hidden: r.status === "hidden",
            isReply: r.parentId !== null,
            targetLabel: r.chapterNumber !== null ? `${r.seriesTitle} · ${chapterLabel(r.chapterNumber)}` : r.seriesTitle,
            targetHref: (r.chapterNumber !== null ? readHref(r.slug, r.chapterNumber) : seriesHref(r.slug)) + "#yorumlar",
            createdAt: formatDateTime(r.createdAt),
            edited: !!r.editedAt,
          }))}
        />
      )}
    </>
  );
}
