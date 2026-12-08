import "server-only";
// Admin kullanıcı/yorum/denetim sayfalarının veri sorguları.
import { and, asc, count, desc, eq, gte, inArray, isNull, lt, or, sql, type SQL } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import { db, schema } from "@/db";

const { user, session, comment, commentReport, series, chapter, favorite, auditLog } = schema;

/** LIKE için kaçışlı desen (%, _ ve \ düz karakter sayılır). */
export function likeAny(col: SQL | Parameters<typeof eq>[0], term: string): SQL {
  const p = `%${term.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
  return sql`${col} LIKE ${p} ESCAPE '\\'`;
}

export function pageParam(v: string | string[] | undefined): number {
  const n = Number(Array.isArray(v) ? v[0] : v);
  return Number.isInteger(n) && n > 0 ? n : 1;
}

export function strParam(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v)?.trim().slice(0, 200) ?? "";
}

// ---------------- Kullanıcılar ----------------

export const USERS_PER_PAGE = 25;

export async function listUsers(opts: { q: string; role: string; banned: string; page: number }) {
  const now = Date.now();
  const conds: SQL[] = [];
  if (opts.q) conds.push(or(likeAny(user.name, opts.q), likeAny(user.email, opts.q))!);
  if (opts.role === "user" || opts.role === "moderator" || opts.role === "admin") conds.push(eq(user.role, opts.role));
  const activeBan = sql`(${user.banned} = 1 AND (${user.banExpires} IS NULL OR ${user.banExpires} > ${now}))`;
  if (opts.banned === "yes") conds.push(activeBan);
  if (opts.banned === "no") conds.push(sql`NOT ${activeBan}`);
  const where = conds.length ? and(...conds) : undefined;
  const [{ total }] = await db.select({ total: count() }).from(user).where(where);
  const rows = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      image: user.image,
      emailVerified: user.emailVerified,
      role: user.role,
      banned: user.banned,
      banExpires: user.banExpires,
      createdAt: user.createdAt,
    })
    .from(user)
    .where(where)
    .orderBy(desc(user.createdAt))
    .limit(USERS_PER_PAGE)
    .offset((opts.page - 1) * USERS_PER_PAGE);
  return { rows, total, now };
}

export async function getUserDetail(id: string) {
  const now = Date.now();
  const [u] = await db.select().from(user).where(eq(user.id, id));
  if (!u) return null;
  const [[fav], [com], [made], [received]] = await Promise.all([
    db.select({ n: count() }).from(favorite).where(eq(favorite.userId, id)),
    db.select({ n: count() }).from(comment).where(eq(comment.userId, id)),
    db.select({ n: count() }).from(commentReport).where(eq(commentReport.reporterId, id)),
    db
      .select({ n: count() })
      .from(commentReport)
      .innerJoin(comment, eq(commentReport.commentId, comment.id))
      .where(eq(comment.userId, id)),
  ]);
  const recentComments = await db
    .select({
      id: comment.id,
      body: comment.body,
      status: comment.status,
      spoiler: comment.spoiler,
      createdAt: comment.createdAt,
      slug: series.slug,
      seriesTitle: series.title,
      chapterNumber: chapter.number,
    })
    .from(comment)
    .innerJoin(series, eq(comment.seriesId, series.id))
    .leftJoin(chapter, eq(comment.chapterId, chapter.id))
    .where(eq(comment.userId, id))
    .orderBy(desc(comment.createdAt))
    .limit(10);
  const sessions = await db
    .select({
      id: session.id,
      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
      expiresAt: session.expiresAt,
      ipAddress: session.ipAddress,
      userAgent: session.userAgent,
    })
    .from(session)
    .where(and(eq(session.userId, id), sql`${session.expiresAt} > ${now}`))
    .orderBy(desc(session.updatedAt));
  // Güvenlik: oturum belirteci (token) asla seçilmez.
  return {
    user: u,
    stats: { favorites: fav.n, comments: com.n, reportsMade: made.n, reportsReceived: received.n },
    recentComments,
    sessions,
    /** Sorgu anı (yasak süresi karşılaştırmaları için). */
    now,
  };
}

// ---------------- Yorumlar ----------------

export const COMMENTS_PER_PAGE = 25;

const commentFields = {
  id: comment.id,
  body: comment.body,
  status: comment.status,
  spoiler: comment.spoiler,
  createdAt: comment.createdAt,
  parentId: comment.parentId,
  authorId: user.id,
  authorName: user.name,
  authorEmail: user.email,
  slug: series.slug,
  seriesTitle: series.title,
  chapterNumber: chapter.number,
};

/** Açık şikâyetler, yoruma göre gruplanmış (en çok şikâyet alan önce). */
export async function listOpenReportGroups(page: number) {
  const grouped = db
    .select({
      commentId: commentReport.commentId,
      reportCount: count().as("report_count"),
      lastAt: sql<number>`max(${commentReport.createdAt})`.as("last_at"),
    })
    .from(commentReport)
    .where(eq(commentReport.status, "open"))
    .groupBy(commentReport.commentId)
    .as("g");
  const [{ total }] = await db
    .select({ total: sql<number>`count(distinct ${commentReport.commentId})` })
    .from(commentReport)
    .where(eq(commentReport.status, "open"));
  const groups = await db
    .select({ ...commentFields, reportCount: grouped.reportCount })
    .from(grouped)
    .innerJoin(comment, eq(comment.id, grouped.commentId))
    .innerJoin(user, eq(comment.userId, user.id))
    .innerJoin(series, eq(comment.seriesId, series.id))
    .leftJoin(chapter, eq(comment.chapterId, chapter.id))
    .orderBy(desc(grouped.reportCount), desc(grouped.lastAt))
    .limit(COMMENTS_PER_PAGE)
    .offset((page - 1) * COMMENTS_PER_PAGE);
  const ids = groups.map((g) => g.id);
  const reporter = alias(user, "reporter");
  const reports = ids.length
    ? await db
        .select({
          id: commentReport.id,
          commentId: commentReport.commentId,
          reason: commentReport.reason,
          note: commentReport.note,
          createdAt: commentReport.createdAt,
          reporterId: reporter.id,
          reporterName: reporter.name,
        })
        .from(commentReport)
        .innerJoin(reporter, eq(commentReport.reporterId, reporter.id))
        .where(and(eq(commentReport.status, "open"), inArray(commentReport.commentId, ids)))
        .orderBy(asc(commentReport.createdAt))
    : [];
  return {
    total: Number(total),
    groups: groups.map((g) => ({ ...g, reports: reports.filter((r) => r.commentId === g.id) })),
  };
}

/** Çözülmüş / reddedilmiş şikâyet geçmişi. */
export async function listClosedReports(page: number) {
  const reporter = alias(user, "reporter");
  const resolver = alias(user, "resolver");
  const where = sql`${commentReport.status} <> 'open'`;
  const [{ total }] = await db.select({ total: count() }).from(commentReport).where(where);
  const rows = await db
    .select({
      id: commentReport.id,
      commentId: commentReport.commentId,
      reason: commentReport.reason,
      note: commentReport.note,
      status: commentReport.status,
      createdAt: commentReport.createdAt,
      resolvedAt: commentReport.resolvedAt,
      reporterName: reporter.name,
      resolverName: resolver.name,
      commentBody: comment.body,
      commentStatus: comment.status,
      authorId: comment.userId,
      slug: series.slug,
      seriesTitle: series.title,
      chapterNumber: chapter.number,
    })
    .from(commentReport)
    .innerJoin(comment, eq(commentReport.commentId, comment.id))
    .innerJoin(series, eq(comment.seriesId, series.id))
    .leftJoin(chapter, eq(comment.chapterId, chapter.id))
    .innerJoin(reporter, eq(commentReport.reporterId, reporter.id))
    .leftJoin(resolver, eq(commentReport.resolvedBy, resolver.id))
    .where(where)
    .orderBy(desc(commentReport.resolvedAt), desc(commentReport.id))
    .limit(COMMENTS_PER_PAGE)
    .offset((page - 1) * COMMENTS_PER_PAGE);
  return { rows, total };
}

export async function listAllComments(opts: { q: string; user: string; status: string; page: number }) {
  const conds: SQL[] = [];
  if (opts.q) conds.push(likeAny(comment.body, opts.q));
  if (opts.user) conds.push(or(likeAny(user.name, opts.user), likeAny(user.email, opts.user), eq(user.id, opts.user))!);
  if (opts.status === "visible" || opts.status === "hidden" || opts.status === "deleted") conds.push(eq(comment.status, opts.status));
  const where = conds.length ? and(...conds) : undefined;
  const [{ total }] = await db
    .select({ total: count() })
    .from(comment)
    .innerJoin(user, eq(comment.userId, user.id))
    .where(where);
  const openReports = db
    .select({ commentId: commentReport.commentId, n: count().as("open_n") })
    .from(commentReport)
    .where(eq(commentReport.status, "open"))
    .groupBy(commentReport.commentId)
    .as("r");
  const rows = await db
    .select({ ...commentFields, openReports: openReports.n })
    .from(comment)
    .innerJoin(user, eq(comment.userId, user.id))
    .innerJoin(series, eq(comment.seriesId, series.id))
    .leftJoin(chapter, eq(comment.chapterId, chapter.id))
    .leftJoin(openReports, eq(openReports.commentId, comment.id))
    .where(where)
    .orderBy(desc(comment.createdAt))
    .limit(COMMENTS_PER_PAGE)
    .offset((opts.page - 1) * COMMENTS_PER_PAGE);
  return { rows, total };
}

export async function countOpenReportedComments() {
  const [{ n }] = await db
    .select({ n: sql<number>`count(distinct ${commentReport.commentId})` })
    .from(commentReport)
    .where(eq(commentReport.status, "open"));
  return Number(n);
}

// ---------------- Denetim kaydı ----------------

export const AUDIT_PER_PAGE = 50;

/** "YYYY-MM-DD" → Türkiye saatine göre gün başlangıcı; geçersizse null. */
export function parseDay(v: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const d = new Date(`${v}T00:00:00+03:00`); // Türkiye saati (UTC+3), formatDateTime ile tutarlı
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function listAudit(opts: { action: string; actor: string; from: string; to: string; page: number }) {
  const conds: SQL[] = [];
  if (opts.action) {
    // Tam eşleşme ya da önek ("user" → user.*)
    conds.push(or(eq(auditLog.action, opts.action), sql`${auditLog.action} LIKE ${opts.action.replace(/[\\%_]/g, (m) => `\\${m}`) + ".%"} ESCAPE '\\'`)!);
  }
  if (opts.actor === "system") conds.push(isNull(auditLog.actorId));
  else if (opts.actor) conds.push(eq(auditLog.actorId, opts.actor));
  const from = parseDay(opts.from);
  if (from) conds.push(gte(auditLog.createdAt, from));
  const to = parseDay(opts.to);
  if (to) conds.push(lt(auditLog.createdAt, new Date(to.getTime() + 86400000)));
  const where = conds.length ? and(...conds) : undefined;
  const [{ total }] = await db.select({ total: count() }).from(auditLog).where(where);
  const rows = await db
    .select({
      id: auditLog.id,
      action: auditLog.action,
      targetType: auditLog.targetType,
      targetId: auditLog.targetId,
      meta: auditLog.meta,
      createdAt: auditLog.createdAt,
      actorId: auditLog.actorId,
      actorName: user.name,
      actorEmail: user.email,
    })
    .from(auditLog)
    .leftJoin(user, eq(auditLog.actorId, user.id))
    .where(where)
    .orderBy(desc(auditLog.createdAt), desc(auditLog.id))
    .limit(AUDIT_PER_PAGE)
    .offset((opts.page - 1) * AUDIT_PER_PAGE);
  return { rows, total };
}

export async function auditFilterOptions() {
  const actions = await db.selectDistinct({ action: auditLog.action }).from(auditLog).orderBy(asc(auditLog.action));
  const actors = await db
    .selectDistinct({ id: user.id, name: user.name, email: user.email })
    .from(auditLog)
    .innerJoin(user, eq(auditLog.actorId, user.id))
    .orderBy(asc(user.name));
  const names = actions.map((a) => a.action);
  const prefixes = [...new Set(names.map((a) => a.split(".")[0]).filter(Boolean))].filter((p) =>
    names.some((n) => n.startsWith(`${p}.`)),
  );
  return { actions: names, prefixes, actors };
}
