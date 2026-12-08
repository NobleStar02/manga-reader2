"use server";
// Admin: kullanıcılar, yorum moderasyonu, site ayarları. Her aksiyon izni kendisi kontrol eder.
import { and, eq, isNull, or, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema } from "@/db";
import type { ActionResult } from "@/components/admin/action-result";
import { audit } from "@/lib/audit";
import { auth } from "@/lib/auth";
import { notify } from "@/lib/notify";
import { checkPermission } from "@/lib/session";
import { getSettings, setSetting, type SiteSettings } from "@/lib/settings";


const ROLE_LABELS: Record<string, string> = { user: "Kullanıcı", moderator: "Moderatör", admin: "Yönetici" };

function fail(error: string): ActionResult {
  return { ok: false, error };
}

function invalid(error: z.ZodError): ActionResult {
  return { ok: false, error: error.issues[0]?.message ?? "Geçersiz giriş.", fieldErrors: z.flattenError(error).fieldErrors as Record<string, string[] | undefined> };
}

function errorMessage(e: unknown): string {
  if (e && typeof e === "object" && "body" in e) {
    const body = (e as { body?: { message?: string } }).body;
    if (body?.message) return body.message;
  }
  return e instanceof Error ? e.message : "Beklenmeyen bir hata oluştu.";
}

/** Yasaklı sayılmayan (aktif) admin sayısı. */
async function activeAdminCount(): Promise<number> {
  const now = new Date();
  const [row] = await db
    .select({ n: sql<number>`count(*)` })
    .from(schema.user)
    .where(
      and(
        eq(schema.user.role, "admin"),
        or(isNull(schema.user.banned), eq(schema.user.banned, false), and(eq(schema.user.banned, true), sql`${schema.user.banExpires} IS NOT NULL AND ${schema.user.banExpires} <= ${now.getTime()}`)),
      ),
    );
  return Number(row?.n ?? 0);
}

async function findUser(id: string) {
  const [u] = await db.select().from(schema.user).where(eq(schema.user.id, id));
  return u ?? null;
}

function isActivelyBanned(u: { banned: boolean | null; banExpires: Date | null }) {
  return !!u.banned && (!u.banExpires || u.banExpires.getTime() > Date.now());
}

function revalidateUser(id: string) {
  revalidatePath("/admin/kullanicilar");
  revalidatePath(`/admin/kullanicilar/${id}`);
  revalidatePath("/admin/denetim");
}

// ---------------- Kullanıcılar ----------------

const userIdSchema = z.string().trim().min(1).max(200);

const roleSchema = z.object({
  userId: userIdSchema,
  role: z.enum(["user", "moderator", "admin"]),
});

export async function setUserRole(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const perm = await checkPermission("users.manage");
  if (!perm.ok) return fail(perm.error);
  const parsed = roleSchema.safeParse({ userId: formData.get("userId"), role: formData.get("role") });
  if (!parsed.success) return fail("Geçersiz rol.");
  const { userId, role } = parsed.data;
  const me = perm.session.user;
  if (userId === me.id) return fail("Kendi rolünüzü değiştiremezsiniz.");
  const target = await findUser(userId);
  if (!target) return fail("Kullanıcı bulunamadı.");
  if (target.role === role) return { ok: true, message: "Rol zaten bu." };
  if (target.role === "admin" && role !== "admin" && !isActivelyBanned(target) && (await activeAdminCount()) <= 1) {
    return fail("Son yöneticinin rolü düşürülemez.");
  }
  try {
    // Eklenti tipleri yalnızca "user" | "admin" bilir; "moderator" çalışma zamanında geçerlidir (özel roller tanımlı değil).
    await auth.api.setRole({ body: { userId, role: role as "admin" }, headers: await headers() });
  } catch (e) {
    return fail(errorMessage(e));
  }
  await audit(me.id, "user.role", { type: "user", id: userId }, { from: target.role, to: role });
  await notify([userId], {
    type: "moderation",
    title: `Rolünüz değişti: ${ROLE_LABELS[role]}`,
    body: `Hesabınızın rolü ${ROLE_LABELS[target.role] ?? target.role} yerine ${ROLE_LABELS[role]} olarak güncellendi.`,
  });
  revalidateUser(userId);
  return { ok: true, message: "Rol güncellendi." };
}

const BAN_DURATIONS = { "1d": 86400, "7d": 7 * 86400, "30d": 30 * 86400, perm: 0 } as const;
const BAN_LABELS: Record<keyof typeof BAN_DURATIONS, string> = { "1d": "1 gün", "7d": "7 gün", "30d": "30 gün", perm: "süresiz" };

const banSchema = z.object({
  userId: userIdSchema,
  reason: z.string().trim().min(3, "Gerekçe en az 3 karakter olmalı.").max(500, "Gerekçe en fazla 500 karakter olabilir."),
  duration: z.enum(["1d", "7d", "30d", "perm"]),
});

export async function banUser(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const perm = await checkPermission("users.manage");
  if (!perm.ok) return fail(perm.error);
  const parsed = banSchema.safeParse({ userId: formData.get("userId"), reason: formData.get("reason"), duration: formData.get("duration") });
  if (!parsed.success) return invalid(parsed.error);
  const { userId, reason, duration } = parsed.data;
  const me = perm.session.user;
  if (userId === me.id) return fail("Kendinizi yasaklayamazsınız.");
  const target = await findUser(userId);
  if (!target) return fail("Kullanıcı bulunamadı.");
  if (target.role === "admin" && !isActivelyBanned(target) && (await activeAdminCount()) <= 1) {
    return fail("Son yönetici yasaklanamaz.");
  }
  const seconds = BAN_DURATIONS[duration];
  try {
    // banUser kullanıcının tüm oturumlarını da kapatır.
    await auth.api.banUser({
      body: { userId, banReason: reason, ...(seconds ? { banExpiresIn: seconds } : {}) },
      headers: await headers(),
    });
  } catch (e) {
    return fail(errorMessage(e));
  }
  await audit(me.id, "user.ban", { type: "user", id: userId }, { reason, duration, sessionsRevoked: true });
  await notify([userId], {
    type: "moderation",
    title: "Hesabınız askıya alındı",
    body: `Süre: ${BAN_LABELS[duration]}. Gerekçe: ${reason}`,
  });
  revalidateUser(userId);
  return { ok: true, message: "Kullanıcı yasaklandı ve oturumları kapatıldı." };
}

export async function unbanUser(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const perm = await checkPermission("users.manage");
  if (!perm.ok) return fail(perm.error);
  const parsed = userIdSchema.safeParse(formData.get("userId"));
  if (!parsed.success) return fail("Geçersiz kullanıcı.");
  const userId = parsed.data;
  const target = await findUser(userId);
  if (!target) return fail("Kullanıcı bulunamadı.");
  if (!target.banned) return { ok: true, message: "Kullanıcı zaten yasaklı değil." };
  try {
    await auth.api.unbanUser({ body: { userId }, headers: await headers() });
  } catch (e) {
    return fail(errorMessage(e));
  }
  await audit(perm.session.user.id, "user.unban", { type: "user", id: userId }, { previousReason: target.banReason });
  await notify([userId], { type: "moderation", title: "Hesabınızın yasağı kaldırıldı" });
  revalidateUser(userId);
  return { ok: true, message: "Yasak kaldırıldı." };
}

const revokeOneSchema = z.object({ userId: userIdSchema, sessionId: z.string().trim().min(1).max(200) });

export async function revokeUserSession(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const perm = await checkPermission("users.manage");
  if (!perm.ok) return fail(perm.error);
  const parsed = revokeOneSchema.safeParse({ userId: formData.get("userId"), sessionId: formData.get("sessionId") });
  if (!parsed.success) return fail("Geçersiz oturum.");
  const { userId, sessionId } = parsed.data;
  if (sessionId === perm.session.session.id) return fail("Şu an kullandığınız oturumu buradan kapatamazsınız.");
  // Belirteç istemciye gönderilmez; sunucuda kimlikten bulunur.
  const [s] = await db
    .select({ token: schema.session.token })
    .from(schema.session)
    .where(and(eq(schema.session.id, sessionId), eq(schema.session.userId, userId)));
  if (!s) return fail("Oturum bulunamadı.");
  try {
    await auth.api.revokeUserSession({ body: { sessionToken: s.token }, headers: await headers() });
  } catch (e) {
    return fail(errorMessage(e));
  }
  await audit(perm.session.user.id, "user.sessions.revoke", { type: "user", id: userId }, { sessionId, all: false });
  revalidateUser(userId);
  return { ok: true, message: "Oturum kapatıldı." };
}

export async function revokeAllUserSessions(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const perm = await checkPermission("users.manage");
  if (!perm.ok) return fail(perm.error);
  const parsed = userIdSchema.safeParse(formData.get("userId"));
  if (!parsed.success) return fail("Geçersiz kullanıcı.");
  const userId = parsed.data;
  if (userId === perm.session.user.id) return fail("Kendi oturumlarınızı hesap güvenliği sayfasından yönetin.");
  if (!(await findUser(userId))) return fail("Kullanıcı bulunamadı.");
  try {
    await auth.api.revokeUserSessions({ body: { userId }, headers: await headers() });
  } catch (e) {
    return fail(errorMessage(e));
  }
  await audit(perm.session.user.id, "user.sessions.revoke", { type: "user", id: userId }, { all: true });
  revalidateUser(userId);
  return { ok: true, message: "Tüm oturumlar kapatıldı." };
}

export async function deleteUser(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const perm = await checkPermission("users.manage");
  if (!perm.ok) return fail(perm.error);
  const parsed = userIdSchema.safeParse(formData.get("userId"));
  if (!parsed.success) return fail("Geçersiz kullanıcı.");
  const userId = parsed.data;
  const me = perm.session.user;
  if (userId === me.id) return fail("Kendi hesabınızı buradan silemezsiniz.");
  const target = await findUser(userId);
  if (!target) return fail("Kullanıcı bulunamadı.");
  if (target.role === "admin" && !isActivelyBanned(target) && (await activeAdminCount()) <= 1) {
    return fail("Son yönetici silinemez.");
  }
  try {
    await auth.api.removeUser({ body: { userId }, headers: await headers() });
  } catch (e) {
    return fail(errorMessage(e));
  }
  await audit(me.id, "user.delete", { type: "user", id: userId }, { name: target.name, email: target.email, role: target.role });
  revalidatePath("/admin/kullanicilar");
  revalidatePath("/admin/yorumlar");
  revalidatePath("/admin/denetim");
  // Ayrıntı sayfası artık yok: listeye dön.
  redirect("/admin/kullanicilar?silindi=1");
}

// ---------------- Yorumlar ve şikâyetler ----------------

const commentIdSchema = z.coerce.number().int().positive();

function revalidateComments() {
  revalidatePath("/admin/yorumlar");
  revalidatePath("/admin/denetim");
}

async function commentWithTarget(id: number) {
  const [c] = await db
    .select({
      id: schema.comment.id,
      userId: schema.comment.userId,
      status: schema.comment.status,
      body: schema.comment.body,
      slug: schema.series.slug,
      seriesTitle: schema.series.title,
      chapterNumber: schema.chapter.number,
    })
    .from(schema.comment)
    .innerJoin(schema.series, eq(schema.comment.seriesId, schema.series.id))
    .leftJoin(schema.chapter, eq(schema.comment.chapterId, schema.chapter.id))
    .where(eq(schema.comment.id, id));
  return c ?? null;
}

function commentLink(c: { slug: string; chapterNumber: number | null }) {
  return c.chapterNumber === null ? `/series/${c.slug}` : `/read/${c.slug}/${c.chapterNumber}`;
}

function revalidatePublic(c: { slug: string; chapterNumber: number | null }) {
  revalidatePath(`/series/${c.slug}`);
  if (c.chapterNumber !== null) revalidatePath(`/read/${c.slug}/${c.chapterNumber}`);
}

async function closeOpenReports(commentId: number, status: "resolved" | "dismissed", actorId: string) {
  const rows = await db
    .update(schema.commentReport)
    .set({ status, resolvedBy: actorId, resolvedAt: new Date() })
    .where(and(eq(schema.commentReport.commentId, commentId), eq(schema.commentReport.status, "open")))
    .returning({ id: schema.commentReport.id });
  return rows.map((r) => r.id);
}

/** Yorumu gizler. resolveReports=1 ise açık şikâyetleri de "çözüldü" yapar. */
export async function hideComment(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const perm = await checkPermission("comments.moderate");
  if (!perm.ok) return fail(perm.error);
  const parsed = commentIdSchema.safeParse(formData.get("commentId"));
  if (!parsed.success) return fail("Geçersiz yorum.");
  const id = parsed.data;
  const resolve = formData.get("resolveReports") === "1";
  const c = await commentWithTarget(id);
  if (!c) return fail("Yorum bulunamadı.");
  const me = perm.session.user.id;
  let hidden = false;
  if (c.status === "visible") {
    await db.update(schema.comment).set({ status: "hidden" }).where(eq(schema.comment.id, id));
    hidden = true;
    await audit(me, "comment.hide", { type: "comment", id }, { authorId: c.userId });
    if (c.userId !== me) {
      await notify([c.userId], {
        type: "moderation",
        title: "Yorumunuz gizlendi",
        body: `"${c.seriesTitle}" serisindeki yorumunuz moderatör tarafından gizlendi: ${c.body.slice(0, 120)}`,
        link: commentLink(c),
      });
    }
  }
  if (resolve) {
    const ids = await closeOpenReports(id, "resolved", me);
    if (ids.length) await audit(me, "report.resolve", { type: "comment", id }, { reportIds: ids, hidden });
  }
  revalidateComments();
  revalidatePublic(c);
  const parts = [hidden ? "Yorum gizlendi" : c.status === "visible" ? "" : "Yorum zaten görünür değil", resolve ? "şikâyetler çözüldü" : ""].filter(Boolean);
  const msg = parts.join(", ");
  return { ok: true, message: msg.charAt(0).toLocaleUpperCase("tr-TR") + msg.slice(1) + "." };
}

export async function unhideComment(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const perm = await checkPermission("comments.moderate");
  if (!perm.ok) return fail(perm.error);
  const parsed = commentIdSchema.safeParse(formData.get("commentId"));
  if (!parsed.success) return fail("Geçersiz yorum.");
  const id = parsed.data;
  const c = await commentWithTarget(id);
  if (!c) return fail("Yorum bulunamadı.");
  if (c.status !== "hidden") return fail("Yalnızca gizlenmiş yorumlar geri açılabilir.");
  await db.update(schema.comment).set({ status: "visible" }).where(eq(schema.comment.id, id));
  await audit(perm.session.user.id, "comment.unhide", { type: "comment", id }, { authorId: c.userId });
  revalidateComments();
  revalidatePublic(c);
  return { ok: true, message: "Yorum yeniden görünür." };
}

/** Kalıcı silme (yalnızca admin). Yanıtlar da silinir; şikâyetler cascade ile gider. */
export async function deleteComment(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const perm = await checkPermission("content.delete");
  if (!perm.ok) return fail(perm.error);
  const parsed = commentIdSchema.safeParse(formData.get("commentId"));
  if (!parsed.success) return fail("Geçersiz yorum.");
  const id = parsed.data;
  const c = await commentWithTarget(id);
  if (!c) return fail("Yorum bulunamadı.");
  const openReports = await db
    .select({ id: schema.commentReport.id })
    .from(schema.commentReport)
    .where(and(eq(schema.commentReport.commentId, id), eq(schema.commentReport.status, "open")));
  const replies = await db.delete(schema.comment).where(eq(schema.comment.parentId, id)).returning({ id: schema.comment.id });
  await db.delete(schema.comment).where(eq(schema.comment.id, id));
  await audit(
    perm.session.user.id,
    "comment.delete",
    { type: "comment", id },
    { authorId: c.userId, body: c.body.slice(0, 500), repliesDeleted: replies.map((r) => r.id), openReportsClosed: openReports.length },
  );
  revalidateComments();
  revalidatePublic(c);
  return { ok: true, message: "Yorum kalıcı olarak silindi." };
}

export async function dismissReports(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const perm = await checkPermission("comments.moderate");
  if (!perm.ok) return fail(perm.error);
  const parsed = commentIdSchema.safeParse(formData.get("commentId"));
  if (!parsed.success) return fail("Geçersiz yorum.");
  const id = parsed.data;
  const ids = await closeOpenReports(id, "dismissed", perm.session.user.id);
  if (!ids.length) return fail("Açık şikâyet yok.");
  await audit(perm.session.user.id, "report.dismiss", { type: "comment", id }, { reportIds: ids });
  revalidateComments();
  return { ok: true, message: "Şikâyetler reddedildi." };
}

// ---------------- Site ayarları ----------------

const settingsSchema = z.object({
  siteName: z.string().trim().min(1, "Site adı boş olamaz.").max(80, "Site adı en fazla 80 karakter olabilir."),
  announcement: z.string().trim().max(500, "Duyuru en fazla 500 karakter olabilir."),
  registrationOpen: z.boolean(),
  commentsEnabled: z.boolean(),
  maintenanceMode: z.boolean(),
  maxUploadMb: z.coerce.number().int("Tam sayı girin.").min(1, "En az 1 MB.").max(200, "En fazla 200 MB."),
});

export async function updateSettings(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const perm = await checkPermission("settings.manage");
  if (!perm.ok) return fail(perm.error);
  const parsed = settingsSchema.safeParse({
    siteName: formData.get("siteName") ?? "",
    announcement: formData.get("announcement") ?? "",
    registrationOpen: formData.get("registrationOpen") === "on",
    commentsEnabled: formData.get("commentsEnabled") === "on",
    maintenanceMode: formData.get("maintenanceMode") === "on",
    maxUploadMb: formData.get("maxUploadMb"),
  });
  if (!parsed.success) return invalid(parsed.error);
  const next: SiteSettings = parsed.data;
  const current = await getSettings();
  const changed = (Object.keys(next) as (keyof SiteSettings)[]).filter((k) => current[k] !== next[k]);
  if (!changed.length) return { ok: true, message: "Değişiklik yok." };
  for (const k of changed) {
    await setSetting(k, next[k] as never);
  }
  await audit(
    perm.session.user.id,
    "settings.update",
    { type: "settings" },
    { changed, values: Object.fromEntries(changed.map((k) => [k, next[k]])) },
  );
  // Ayarlar tüm siteyi etkiler (duyuru, bakım, kayıt).
  revalidatePath("/", "layout");
  return { ok: true, message: "Ayarlar kaydedildi." };
}

