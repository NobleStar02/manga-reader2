import "server-only";
// Herkese açık sitenin veritabanı okumaları.
// - "use cache" fonksiyonları oturumdan bağımsızdır; "series" ve `series:${slug}` etiketleriyle önbelleğe alınır
//   (admin işlemleri revalidatePath/updateTag ile tazeler; ayrıca kısa ömür güvenlik ağıdır).
// - Zamana bağlı görünürlük (publishAt <= şimdi) önbellek DIŞINDA uygulanır: önbellek tüm bölümleri yayın zamanıyla döndürür.
// - Oturuma bağlı okumalar (favori, puan, ilerleme, yorum görünürlüğü) önbelleğe alınmaz.
import { and, asc, avg, count, desc, eq, inArray, isNull, lt, lte, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import { cache } from "react";
import { getSession } from "@/lib/session";
import { db, schema } from "@/db";
import {
  asDirection,
  asStatus,
  filterSeries,
  type GenreRef,
  type SeriesFilter,
  type SeriesSummary,
} from "@/lib/catalog";

const S = schema.series;
const C = schema.chapter;

export interface ChapterInfo {
  id: number;
  number: number;
  title: string;
  publishAt: number; // ms
  pageCount: number;
  views: number;
}

export interface SeriesDetail extends Omit<SeriesSummary, "chapterCount" | "updatedAt"> {
  published: boolean;
  createdAt: number;
  chapters: ChapterInfo[]; // numaraya göre artan; zamanlanmışlar dahil
}

export interface PageImage {
  url: string;
  width: number | null;
  height: number | null;
}

function splitAlt(s: string): string[] {
  return s
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
}

/** Verilen seri satırları için tür, puan ve bölüm bilgilerini toplayıp ayrıntıya dönüştürür. */
async function hydrate(rows: (typeof S.$inferSelect)[]): Promise<SeriesDetail[]> {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const [genreRows, ratingRows, chapterRows] = await Promise.all([
    db
      .select({ seriesId: schema.seriesGenre.seriesId, slug: schema.genre.slug, name: schema.genre.name })
      .from(schema.seriesGenre)
      .innerJoin(schema.genre, eq(schema.genre.id, schema.seriesGenre.genreId))
      .where(inArray(schema.seriesGenre.seriesId, ids)),
    db
      .select({ seriesId: schema.rating.seriesId, avg: avg(schema.rating.score), n: count() })
      .from(schema.rating)
      .where(inArray(schema.rating.seriesId, ids))
      .groupBy(schema.rating.seriesId),
    db
      .select({
        id: C.id,
        seriesId: C.seriesId,
        number: C.number,
        title: C.title,
        publishAt: C.publishAt,
        views: C.views,
        pageCount: sql<number>`(select count(*) from "page" p where p."chapter_id" = "chapter"."id")`,
      })
      .from(C)
      .where(inArray(C.seriesId, ids))
      .orderBy(asc(C.number)),
  ]);

  return rows.map((r) => {
    const rating = ratingRows.find((x) => x.seriesId === r.id);
    return {
      id: r.id,
      slug: r.slug,
      title: r.title,
      altTitles: splitAlt(r.altTitles),
      author: r.author,
      artist: r.artist,
      description: r.description,
      status: asStatus(r.status),
      direction: asDirection(r.direction) ?? "rtl",
      cover: r.coverUrl,
      genres: genreRows
        .filter((g) => g.seriesId === r.id)
        .map((g): GenreRef => ({ slug: g.slug, name: g.name }))
        .sort((a, b) => a.name.localeCompare(b.name, "tr")),
      views: r.views,
      ratingAvg: rating?.avg != null ? Math.round(Number(rating.avg) * 10) / 10 : null,
      ratingCount: rating?.n ?? 0,
      published: r.published,
      createdAt: r.createdAt.getTime(),
      chapters: chapterRows
        .filter((c) => c.seriesId === r.id)
        .map((c) => ({
          id: c.id,
          number: c.number,
          title: c.title,
          publishAt: c.publishAt.getTime(),
          pageCount: Number(c.pageCount),
          views: c.views,
        })),
    };
  });
}

/** Yayınlanmış tüm seriler (ayrıntılı, zamanlanmış bölümler dahil). */
async function loadCatalog(): Promise<SeriesDetail[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("series");
  const rows = await db.select().from(S).where(eq(S.published, true));
  return hydrate(rows);
}

/** Slug ile seri (yayınlanmamış dahil; görünürlük kontrolü çağırana aittir). */
export async function getSeriesBySlug(slug: string): Promise<SeriesDetail | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("series", `series:${slug}`);
  const rows = await db.select().from(S).where(eq(S.slug, slug)).limit(1);
  const [detail] = await hydrate(rows);
  return detail ?? null;
}

export async function getChapterPages(slug: string, chapterId: number): Promise<PageImage[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("series", `series:${slug}`, `chapter:${chapterId}`);
  return db
    .select({ url: schema.page.url, width: schema.page.width, height: schema.page.height })
    .from(schema.page)
    .where(eq(schema.page.chapterId, chapterId))
    .orderBy(asc(schema.page.position));
}

export async function getGenres(): Promise<GenreRef[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("series", "genres");
  const rows = await db.select({ slug: schema.genre.slug, name: schema.genre.name }).from(schema.genre);
  return rows.sort((a, b) => a.name.localeCompare(b.name, "tr"));
}

// ---------- Zamana bağlı görünürlük (önbellek dışı) ----------

/** İstek anı (ms). connection() ile render'ı istek zamanına erteler; yalnızca <Suspense> içinde çağırın. */
export async function requestNow(): Promise<number> {
  await connection();
  return Date.now();
}

/** Okura görünen bölümler: yayın zamanı gelmiş olanlar; yetkili ise zamanlanmışlar da. */
export function visibleChapters(detail: SeriesDetail, now: number, staff = false): ChapterInfo[] {
  return staff ? detail.chapters : detail.chapters.filter((c) => c.publishAt <= now);
}

export function toSummary(d: SeriesDetail, now: number): SeriesSummary {
  const visible = visibleChapters(d, now);
  const latest = visible.reduce((m, c) => Math.max(m, c.publishAt), 0);
  return {
    id: d.id,
    slug: d.slug,
    title: d.title,
    altTitles: d.altTitles,
    author: d.author,
    artist: d.artist,
    description: d.description,
    status: d.status,
    direction: d.direction,
    cover: d.cover,
    genres: d.genres,
    views: d.views,
    ratingAvg: d.ratingAvg,
    ratingCount: d.ratingCount,
    chapterCount: visible.length,
    updatedAt: latest || d.createdAt,
  };
}

/** Yayınlanmış serilerin özeti. `now` istek zamanında okunmalıdır (connection() sonrası). */
export async function getPublishedSeries(now: number): Promise<SeriesSummary[]> {
  const all = await loadCatalog();
  return all.map((d) => toSummary(d, now));
}

/** Sunucu tarafı arama (ana sayfa aynı filtreyi istemcide de uygular). */
export async function searchSeries(filter: SeriesFilter, now: number): Promise<SeriesSummary[]> {
  return filterSeries(await getPublishedSeries(now), filter);
}

/** Yayınlanmış serilerin slug → kapak/başlık/bölüm sayfa sayıları (misafir kütüphanesi ve devam et için). */
export interface SeriesIndexEntry {
  slug: string;
  title: string;
  cover: string;
  chapters: { number: number; pageCount: number }[];
}
export async function getSeriesIndex(now: number): Promise<SeriesIndexEntry[]> {
  const all = await loadCatalog();
  return all.map((d) => ({
    slug: d.slug,
    title: d.title,
    cover: d.cover,
    chapters: visibleChapters(d, now).map((c) => ({ number: c.number, pageCount: c.pageCount })),
  }));
}

export interface LatestChapter {
  slug: string;
  seriesTitle: string;
  cover: string;
  number: number;
  title: string;
  publishAt: number;
}
export async function getLatestChapters(now: number, limit = 12): Promise<LatestChapter[]> {
  const all = await loadCatalog();
  return all
    .flatMap((d) =>
      visibleChapters(d, now).map((c) => ({
        slug: d.slug,
        seriesTitle: d.title,
        cover: d.cover,
        number: c.number,
        title: c.title,
        publishAt: c.publishAt,
      })),
    )
    .sort((a, b) => b.publishAt - a.publishAt || b.number - a.number)
    .slice(0, limit);
}

/** Önceki/sonraki bölüm (numara sırasıyla; ondalıklar dahil). */
export function adjacentChapters(list: ChapterInfo[], chapterId: number) {
  const sorted = [...list].sort((a, b) => a.number - b.number);
  const i = sorted.findIndex((c) => c.id === chapterId);
  return { prev: i > 0 ? sorted[i - 1] : undefined, next: i >= 0 ? sorted[i + 1] : undefined };
}

// ---------- generateStaticParams yardımcıları (derleme zamanı) ----------

export async function listPublishedSlugs(): Promise<string[]> {
  const rows = await db.select({ slug: S.slug }).from(S).where(eq(S.published, true));
  return rows.map((r) => r.slug);
}

export async function listPublishedChapterParams(): Promise<{ slug: string; chapter: string }[]> {
  const rows = await db
    .select({ slug: S.slug, number: C.number })
    .from(C)
    .innerJoin(S, eq(S.id, C.seriesId))
    .where(and(eq(S.published, true), lte(C.publishAt, new Date())));
  return rows.map((r) => ({ slug: r.slug, chapter: String(r.number) }));
}

// ---------- Oturuma bağlı okumalar (önbelleksiz) ----------

/** İstek başına tek oturum okuması (aynı render içinde tekrar kullanılır). Yalnızca <Suspense> içinde çağırın. */
export const getViewerSession = cache(getSession);

export interface ViewerSeriesState {
  favorite: { notify: boolean } | null;
  rating: number | null;
  progress: { chapterId: number; page: number } | null;
}

export async function getViewerSeriesState(userId: string, seriesId: number): Promise<ViewerSeriesState> {
  const [fav, rate, prog] = await Promise.all([
    db
      .select({ notify: schema.favorite.notify })
      .from(schema.favorite)
      .where(and(eq(schema.favorite.userId, userId), eq(schema.favorite.seriesId, seriesId))),
    db
      .select({ score: schema.rating.score })
      .from(schema.rating)
      .where(and(eq(schema.rating.userId, userId), eq(schema.rating.seriesId, seriesId))),
    db
      .select({ chapterId: schema.readingProgress.chapterId, page: schema.readingProgress.page })
      .from(schema.readingProgress)
      .where(and(eq(schema.readingProgress.userId, userId), eq(schema.readingProgress.seriesId, seriesId))),
  ]);
  return {
    favorite: fav[0] ? { notify: fav[0].notify } : null,
    rating: rate[0]?.score ?? null,
    progress: prog[0] ?? null,
  };
}

export interface ContinueItem {
  slug: string;
  title: string;
  cover: string;
  chapter: number;
  page: number;
  updatedAt: number;
}

/** Girişli kullanıcının "okumaya devam et" listesi (veritabanındaki ilerlemeden). */
export async function getContinueReading(userId: string, now: number, limit = 12): Promise<ContinueItem[]> {
  const P = schema.readingProgress;
  const rows = await db
    .select({ slug: S.slug, title: S.title, cover: S.coverUrl, chapter: C.number, page: P.page, updatedAt: P.updatedAt })
    .from(P)
    .innerJoin(S, eq(S.id, P.seriesId))
    .innerJoin(C, eq(C.id, P.chapterId))
    .where(and(eq(P.userId, userId), eq(S.published, true), lte(C.publishAt, new Date(now))))
    .orderBy(desc(P.updatedAt))
    .limit(limit);
  return rows.map((r) => ({ ...r, updatedAt: r.updatedAt.getTime() }));
}

export async function getUserDefaultDirection(userId: string) {
  const [row] = await db
    .select({ d: schema.userSettings.defaultDirection })
    .from(schema.userSettings)
    .where(eq(schema.userSettings.userId, userId));
  return asDirection(row?.d);
}

/** Görüntülenme sayacı: yeni değeri döndürür. */
export async function incrementSeriesViews(seriesId: number): Promise<number | null> {
  const [row] = await db
    .update(S)
    .set({ views: sql`${S.views} + 1` })
    .where(eq(S.id, seriesId))
    .returning({ views: S.views });
  return row?.views ?? null;
}

export async function incrementChapterViews(chapterId: number): Promise<void> {
  await db.update(C).set({ views: sql`${C.views} + 1` }).where(eq(C.id, chapterId));
}

// ---------- Yorumlar ----------

export const COMMENT_PAGE_SIZE = 20;

export interface CommentView {
  id: number;
  parentId: number | null;
  author: { id: string; name: string; image: string | null };
  /** null: silinmiş ya da (yetkisize) gizlenmiş. */
  body: string | null;
  spoiler: boolean;
  status: "visible" | "hidden" | "deleted";
  createdAt: number;
  editedAt: number | null;
  own: boolean;
  replies: CommentView[];
}

export interface CommentPage {
  items: CommentView[];
  nextCursor: number | null;
}

type CommentRow = {
  id: number;
  parentId: number | null;
  userId: string;
  name: string;
  image: string | null;
  body: string;
  spoiler: boolean;
  status: string;
  createdAt: Date;
  editedAt: Date | null;
};

const commentCols = {
  id: schema.comment.id,
  parentId: schema.comment.parentId,
  userId: schema.comment.userId,
  name: schema.user.name,
  image: schema.user.image,
  body: schema.comment.body,
  spoiler: schema.comment.spoiler,
  status: schema.comment.status,
  createdAt: schema.comment.createdAt,
  editedAt: schema.comment.editedAt,
};

export function toCommentView(r: CommentRow, viewerId: string | null, staff: boolean): CommentView {
  const status = r.status === "hidden" || r.status === "deleted" ? r.status : "visible";
  const showBody = status === "visible" || (status === "hidden" && staff);
  return {
    id: r.id,
    parentId: r.parentId,
    author: { id: r.userId, name: r.name, image: r.image },
    body: showBody ? r.body : null,
    spoiler: r.spoiler,
    status,
    createdAt: r.createdAt.getTime(),
    editedAt: r.editedAt ? r.editedAt.getTime() : null,
    own: !!viewerId && viewerId === r.userId,
    replies: [],
  };
}

export async function getCommentById(id: number, viewerId: string | null, staff: boolean) {
  const [r] = await db
    .select(commentCols)
    .from(schema.comment)
    .innerJoin(schema.user, eq(schema.user.id, schema.comment.userId))
    .where(eq(schema.comment.id, id));
  return r ? toCommentView(r, viewerId, staff) : null;
}

/** Üst düzey yorumlar en yeniden eskiye (id imleciyle sayfalı), yanıtlar eskiden yeniye. */
export async function getCommentsPage(opts: {
  seriesId: number;
  chapterId: number | null;
  before?: number | null;
  viewerId: string | null;
  staff: boolean;
}): Promise<CommentPage> {
  const K = schema.comment;
  const where = and(
    eq(K.seriesId, opts.seriesId),
    opts.chapterId == null ? isNull(K.chapterId) : eq(K.chapterId, opts.chapterId),
    isNull(K.parentId),
    opts.before ? lt(K.id, opts.before) : undefined,
  );
  const top = await db
    .select(commentCols)
    .from(K)
    .innerJoin(schema.user, eq(schema.user.id, K.userId))
    .where(where)
    .orderBy(desc(K.id))
    .limit(COMMENT_PAGE_SIZE + 1);
  const hasMore = top.length > COMMENT_PAGE_SIZE;
  const pageRows = top.slice(0, COMMENT_PAGE_SIZE);
  const ids = pageRows.map((r) => r.id);
  const replies = ids.length
    ? await db
        .select(commentCols)
        .from(K)
        .innerJoin(schema.user, eq(schema.user.id, K.userId))
        .where(inArray(K.parentId, ids))
        .orderBy(asc(K.id))
    : [];
  const items = pageRows.map((r) => {
    const v = toCommentView(r, opts.viewerId, opts.staff);
    v.replies = replies.filter((x) => x.parentId === r.id).map((x) => toCommentView(x, opts.viewerId, opts.staff));
    return v;
  });
  return { items, nextCursor: hasMore ? pageRows[pageRows.length - 1].id : null };
}
