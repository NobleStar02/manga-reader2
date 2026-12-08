import "server-only";
import { and, eq, inArray, isNull, lte } from "drizzle-orm";
import { db, schema } from "@/db";

export async function notify(userIds: string[], n: { type: string; title: string; body?: string; link?: string }) {
  if (!userIds.length) return;
  await db.insert(schema.notification).values(userIds.map((userId) => ({ userId, type: n.type, title: n.title, body: n.body ?? "", link: n.link ?? "" })));
}

/**
 * Yayın zamanı gelmiş ve henüz duyurulmamış bölümler için takipçilere bildirim gönderir.
 * Hem bölüm yayınlandığında (admin) hem de periyodik olarak (ana sayfa/admin paneli yüklenirken) çağrılır; tekrar çağrılması güvenlidir.
 */
export async function dispatchDueChapterNotifications() {
  const due = await db
    .select({ id: schema.chapter.id, number: schema.chapter.number, title: schema.chapter.title, seriesId: schema.series.id, slug: schema.series.slug, seriesTitle: schema.series.title })
    .from(schema.chapter)
    .innerJoin(schema.series, eq(schema.chapter.seriesId, schema.series.id))
    .where(and(isNull(schema.chapter.notifiedAt), lte(schema.chapter.publishAt, new Date()), eq(schema.series.published, true)));
  for (const c of due) {
    // Önce işaretle: eşzamanlı çağrılarda çift bildirim olmasın.
    const marked = await db.update(schema.chapter).set({ notifiedAt: new Date() }).where(and(eq(schema.chapter.id, c.id), isNull(schema.chapter.notifiedAt))).returning({ id: schema.chapter.id });
    if (!marked.length) continue;
    const followers = await db
      .select({ userId: schema.favorite.userId })
      .from(schema.favorite)
      .leftJoin(schema.userSettings, eq(schema.userSettings.userId, schema.favorite.userId))
      .where(and(eq(schema.favorite.seriesId, c.seriesId), eq(schema.favorite.notify, true)));
    const ids = followers.map((f) => f.userId);
    if (!ids.length) continue;
    const optedOut = await db.select({ userId: schema.userSettings.userId }).from(schema.userSettings).where(and(inArray(schema.userSettings.userId, ids), eq(schema.userSettings.notifyNewChapter, false)));
    const skip = new Set(optedOut.map((o) => o.userId));
    await notify(ids.filter((id) => !skip.has(id)), {
      type: "new_chapter",
      title: `${c.seriesTitle}: Bölüm ${c.number} yayında`,
      body: c.title,
      link: `/read/${c.slug}/${c.number}`,
    });
  }
}
