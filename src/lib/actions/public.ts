"use server";
// Herkese açık sitenin server action'ları. Her aksiyon oturumu kendisi kontrol eder ve girdiyi zod ile doğrular.
import { and, eq, inArray, isNull } from "drizzle-orm";
import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { notify } from "@/lib/notify";
import { can, getSession } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { getCommentById, getCommentsPage, type CommentPage, type CommentView } from "@/lib/queries";
import { formatChapterNumber } from "@/lib/catalog";

type Fail = { ok: false; error: string };
type Ok<T = object> = { ok: true } & T;
type Result<T = object> = Ok<T> | Fail;

const fail = (error: string): Fail => ({ ok: false, error });
const INVALID = "Geçersiz istek.";

async function currentUser() {
  const s = await getSession();
  if (!s) return null;
  if (s.user.banned) return null; // Better Auth yasaklı oturumları zaten engeller; yine de kontrol.
  return s.user;
}

/** Okura görünür seri + (varsa) bölüm doğrulaması. */
async function loadVisibleSeries(seriesId: number, role: string | null | undefined) {
  const [s] = await db
    .select({ id: schema.series.id, slug: schema.series.slug, title: schema.series.title, published: schema.series.published })
    .from(schema.series)
    .where(eq(schema.series.id, seriesId));
  if (!s) return null;
  if (!s.published && !can(role, "content.manage")) return null;
  return s;
}

async function loadVisibleChapter(seriesId: number, chapterId: number, role: string | null | undefined) {
  const [c] = await db
    .select({ id: schema.chapter.id, number: schema.chapter.number, publishAt: schema.chapter.publishAt })
    .from(schema.chapter)
    .where(and(eq(schema.chapter.id, chapterId), eq(schema.chapter.seriesId, seriesId)));
  if (!c) return null;
  if (c.publishAt.getTime() > Date.now() && !can(role, "content.manage")) return null;
  return c;
}

const id = z.number().int().positive();

// ---------- Favori / bildirim ----------

export async function toggleFavorite(seriesId: number): Promise<Result<{ favorite: boolean; notify: boolean }>> {
  const user = await currentUser();
  if (!user) return fail("Giriş yapmalısınız.");
  if (!id.safeParse(seriesId).success) return fail(INVALID);
  const s = await loadVisibleSeries(seriesId, user.role);
  if (!s) return fail("Seri bulunamadı.");
  const F = schema.favorite;
  const where = and(eq(F.userId, user.id), eq(F.seriesId, seriesId));
  const [existing] = await db.select().from(F).where(where);
  if (existing) {
    await db.delete(F).where(where);
    revalidatePath("/hesap/kutuphane");
    return { ok: true, favorite: false, notify: false };
  }
  await db.insert(F).values({ userId: user.id, seriesId, notify: true }).onConflictDoNothing();
  revalidatePath("/hesap/kutuphane");
  return { ok: true, favorite: true, notify: true };
}

export async function setFavoriteNotify(seriesId: number, on: boolean): Promise<Result<{ notify: boolean }>> {
  const user = await currentUser();
  if (!user) return fail("Giriş yapmalısınız.");
  if (!id.safeParse(seriesId).success || typeof on !== "boolean") return fail(INVALID);
  const F = schema.favorite;
  const rows = await db
    .update(F)
    .set({ notify: on })
    .where(and(eq(F.userId, user.id), eq(F.seriesId, seriesId)))
    .returning({ notify: F.notify });
  if (!rows.length) return fail("Önce seriyi kütüphanenize ekleyin.");
  revalidatePath("/hesap/kutuphane");
  return { ok: true, notify: rows[0].notify };
}

// ---------- Puan ----------

function invalidateSeries(slug: string) {
  updateTag(`series:${slug}`);
  updateTag("series");
}

export async function setRating(seriesId: number, score: number): Promise<Result<{ rating: number }>> {
  const user = await currentUser();
  if (!user) return fail("Giriş yapmalısınız.");
  const parsed = z.object({ seriesId: id, score: z.number().int().min(1).max(5) }).safeParse({ seriesId, score });
  if (!parsed.success) return fail(INVALID);
  const s = await loadVisibleSeries(seriesId, user.role);
  if (!s) return fail("Seri bulunamadı.");
  await db
    .insert(schema.rating)
    .values({ userId: user.id, seriesId, score })
    .onConflictDoUpdate({
      target: [schema.rating.userId, schema.rating.seriesId],
      set: { score, updatedAt: new Date() },
    });
  invalidateSeries(s.slug);
  return { ok: true, rating: score };
}

export async function removeRating(seriesId: number): Promise<Result> {
  const user = await currentUser();
  if (!user) return fail("Giriş yapmalısınız.");
  if (!id.safeParse(seriesId).success) return fail(INVALID);
  const s = await loadVisibleSeries(seriesId, user.role);
  if (!s) return fail("Seri bulunamadı.");
  await db.delete(schema.rating).where(and(eq(schema.rating.userId, user.id), eq(schema.rating.seriesId, seriesId)));
  invalidateSeries(s.slug);
  return { ok: true };
}

// ---------- Okuma ilerlemesi ----------

async function chapterPageCount(chapterId: number) {
  const rows = await db.select({ id: schema.page.id }).from(schema.page).where(eq(schema.page.chapterId, chapterId));
  return rows.length;
}

async function upsertProgress(userId: string, seriesId: number, chapterId: number, page: number, at: Date, completed: boolean) {
  await db
    .insert(schema.readingProgress)
    .values({ userId, seriesId, chapterId, page, updatedAt: at })
    .onConflictDoUpdate({
      target: [schema.readingProgress.userId, schema.readingProgress.seriesId],
      set: { chapterId, page, updatedAt: at },
    });
  await db
    .insert(schema.readHistory)
    .values({ userId, chapterId, completed, readAt: at })
    .onConflictDoUpdate({
      target: [schema.readHistory.userId, schema.readHistory.chapterId],
      // completed bir kez true olduysa geri false yapılmaz.
      set: completed ? { readAt: at, completed: true } : { readAt: at },
    });
}

const progressSchema = z.object({ seriesId: id, chapterId: id, page: z.number().int().min(1).max(10000) });

export async function saveProgress(seriesId: number, chapterId: number, page: number): Promise<Result> {
  const user = await currentUser();
  if (!user) return fail("Giriş yapmalısınız.");
  const parsed = progressSchema.safeParse({ seriesId, chapterId, page });
  if (!parsed.success) return fail(INVALID);
  const s = await loadVisibleSeries(seriesId, user.role);
  const c = s && (await loadVisibleChapter(seriesId, chapterId, user.role));
  if (!s || !c) return fail("Bölüm bulunamadı.");
  const total = await chapterPageCount(chapterId);
  const p = Math.min(page, Math.max(total, 1));
  await upsertProgress(user.id, seriesId, chapterId, p, new Date(), total > 0 && p >= total);
  return { ok: true };
}

const guestEntry = z.object({
  slug: z.string().min(1).max(200),
  chapter: z.number().positive(),
  page: z.number().int().min(1).max(10000),
  updatedAt: z.number().int().nonnegative(),
});

/** Misafirken localStorage'a yazılan ilerlemeyi hesaba aktarır (yenisi kazanır). */
export async function mergeGuestProgress(entries: unknown): Promise<Result<{ merged: number }>> {
  const user = await currentUser();
  if (!user) return fail("Giriş yapmalısınız.");
  const parsed = z.array(guestEntry).max(500).safeParse(entries);
  if (!parsed.success) return fail(INVALID);
  const list = parsed.data;
  if (!list.length) return { ok: true, merged: 0 };

  const now = Date.now();
  const seriesRows = await db
    .select({ id: schema.series.id, slug: schema.series.slug })
    .from(schema.series)
    .where(and(inArray(schema.series.slug, [...new Set(list.map((e) => e.slug))]), eq(schema.series.published, true)));
  let merged = 0;
  for (const e of list) {
    const s = seriesRows.find((r) => r.slug === e.slug);
    if (!s) continue;
    const [c] = await db
      .select({ id: schema.chapter.id, publishAt: schema.chapter.publishAt })
      .from(schema.chapter)
      .where(and(eq(schema.chapter.seriesId, s.id), eq(schema.chapter.number, e.chapter)));
    if (!c || c.publishAt.getTime() > now) continue;
    const [existing] = await db
      .select({ updatedAt: schema.readingProgress.updatedAt })
      .from(schema.readingProgress)
      .where(and(eq(schema.readingProgress.userId, user.id), eq(schema.readingProgress.seriesId, s.id)));
    const at = new Date(Math.min(e.updatedAt || now, now));
    if (existing && existing.updatedAt.getTime() >= at.getTime()) continue;
    const total = await chapterPageCount(c.id);
    const p = Math.min(e.page, Math.max(total, 1));
    await upsertProgress(user.id, s.id, c.id, p, at, total > 0 && p >= total);
    merged++;
  }
  return { ok: true, merged };
}

// ---------- Yorumlar ----------

const bodySchema = z.string().trim().min(1, "Yorum boş olamaz.").max(2000, "Yorum en fazla 2000 karakter olabilir.");

function isStaff(role: string | null | undefined) {
  return can(role, "comments.moderate");
}

export async function loadComments(input: {
  seriesId: number;
  chapterId: number | null;
  before: number;
}): Promise<Result<{ page: CommentPage }>> {
  const parsed = z.object({ seriesId: id, chapterId: id.nullable(), before: id }).safeParse(input);
  if (!parsed.success) return fail(INVALID);
  const s = await getSession();
  const role = s?.user.role;
  const series = await loadVisibleSeries(parsed.data.seriesId, role);
  if (!series) return fail("Seri bulunamadı.");
  if (parsed.data.chapterId != null && !(await loadVisibleChapter(series.id, parsed.data.chapterId, role))) {
    return fail("Bölüm bulunamadı.");
  }
  const page = await getCommentsPage({ ...parsed.data, viewerId: s?.user.id ?? null, staff: isStaff(role) });
  return { ok: true, page };
}

const createSchema = z.object({
  seriesId: id,
  chapterId: id.nullable(),
  parentId: id.nullable(),
  body: bodySchema,
  spoiler: z.boolean(),
});

export async function createComment(input: z.input<typeof createSchema>): Promise<Result<{ comment: CommentView }>> {
  const user = await currentUser();
  if (!user) return fail("Yorum yazmak için giriş yapın.");
  const settings = await getSettings();
  if (!settings.commentsEnabled) return fail("Yorumlar kapalı.");
  const parsed = createSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? INVALID);
  const { seriesId, chapterId, body, spoiler } = parsed.data;
  let { parentId } = parsed.data;

  const series = await loadVisibleSeries(seriesId, user.role);
  if (!series) return fail("Seri bulunamadı.");
  let chapterNumber: number | null = null;
  if (chapterId != null) {
    const c = await loadVisibleChapter(seriesId, chapterId, user.role);
    if (!c) return fail("Bölüm bulunamadı.");
    chapterNumber = c.number;
  }

  let parentAuthor: string | null = null;
  if (parentId != null) {
    const K = schema.comment;
    const [parent] = await db
      .select({ id: K.id, userId: K.userId, parentId: K.parentId, status: K.status })
      .from(K)
      .where(
        and(eq(K.id, parentId), eq(K.seriesId, seriesId), chapterId == null ? isNull(K.chapterId) : eq(K.chapterId, chapterId)),
      );
    if (!parent || parent.status === "deleted") return fail("Yanıtlanan yorum bulunamadı.");
    // Tek seviye: yanıta yanıt üst yoruma bağlanır.
    if (parent.parentId != null) {
      parentId = parent.parentId;
    }
    parentAuthor = parent.userId;
  }

  const [row] = await db
    .insert(schema.comment)
    .values({ userId: user.id, seriesId, chapterId, parentId, body, spoiler })
    .returning({ id: schema.comment.id });

  if (parentAuthor && parentAuthor !== user.id) {
    const [pref] = await db
      .select({ notifyReplies: schema.userSettings.notifyReplies })
      .from(schema.userSettings)
      .where(eq(schema.userSettings.userId, parentAuthor));
    if (pref?.notifyReplies !== false) {
      const where =
        chapterNumber != null
          ? `/read/${series.slug}/${chapterNumber}#yorum-${row.id}`
          : `/series/${series.slug}#yorum-${row.id}`;
      await notify([parentAuthor], {
        type: "reply",
        title: `${user.name} yorumunuza yanıt verdi`,
        body: chapterNumber != null ? `${series.title} – Bölüm ${formatChapterNumber(chapterNumber)}` : series.title,
        link: where,
      });
    }
  }

  const comment = await getCommentById(row.id, user.id, isStaff(user.role));
  if (!comment) return fail("Yorum kaydedilemedi.");
  return { ok: true, comment };
}

async function ownComment(commentId: number, userId: string) {
  const [c] = await db
    .select({ id: schema.comment.id, userId: schema.comment.userId, status: schema.comment.status })
    .from(schema.comment)
    .where(eq(schema.comment.id, commentId));
  if (!c || c.userId !== userId || c.status === "deleted") return null;
  return c;
}

export async function editComment(input: { id: number; body: string; spoiler: boolean }): Promise<Result<{ comment: CommentView }>> {
  const user = await currentUser();
  if (!user) return fail("Giriş yapmalısınız.");
  const settings = await getSettings();
  if (!settings.commentsEnabled) return fail("Yorumlar kapalı.");
  const parsed = z.object({ id, body: bodySchema, spoiler: z.boolean() }).safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? INVALID);
  const c = await ownComment(parsed.data.id, user.id);
  if (!c) return fail("Yorum bulunamadı.");
  if (c.status === "hidden") return fail("Gizlenen yorum düzenlenemez.");
  await db
    .update(schema.comment)
    .set({ body: parsed.data.body, spoiler: parsed.data.spoiler, editedAt: new Date() })
    .where(eq(schema.comment.id, c.id));
  const comment = await getCommentById(c.id, user.id, isStaff(user.role));
  if (!comment) return fail("Yorum bulunamadı.");
  return { ok: true, comment };
}

export async function deleteComment(commentId: number): Promise<Result> {
  const user = await currentUser();
  if (!user) return fail("Giriş yapmalısınız.");
  if (!id.safeParse(commentId).success) return fail(INVALID);
  const c = await ownComment(commentId, user.id);
  if (!c) return fail("Yorum bulunamadı.");
  await db.update(schema.comment).set({ status: "deleted" }).where(eq(schema.comment.id, c.id));
  return { ok: true };
}

const reportSchema = z.object({
  id,
  reason: z.enum(["spam", "spoiler", "abuse", "other"]),
  note: z.string().trim().max(500).default(""),
});

export async function reportComment(input: z.input<typeof reportSchema>): Promise<Result> {
  const user = await currentUser();
  if (!user) return fail("Giriş yapmalısınız.");
  const parsed = reportSchema.safeParse(input);
  if (!parsed.success) return fail(INVALID);
  const { id: commentId, reason, note } = parsed.data;
  const [c] = await db
    .select({ id: schema.comment.id, userId: schema.comment.userId, status: schema.comment.status })
    .from(schema.comment)
    .where(eq(schema.comment.id, commentId));
  if (!c || c.status === "deleted") return fail("Yorum bulunamadı.");
  if (c.userId === user.id) return fail("Kendi yorumunuzu şikâyet edemezsiniz.");
  const R = schema.commentReport;
  const [open] = await db
    .select({ id: R.id })
    .from(R)
    .where(and(eq(R.commentId, commentId), eq(R.reporterId, user.id), eq(R.status, "open")));
  if (open) return fail("Bu yorum için açık bir şikâyetiniz zaten var.");
  await db.insert(R).values({ commentId, reporterId: user.id, reason, note });
  return { ok: true };
}
