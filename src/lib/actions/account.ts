"use server";

import { and, eq, inArray, isNull, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { DELETE_CONFIRM_TEXT } from "@/components/account/constants";
import { db, schema } from "@/db";
import { audit } from "@/lib/audit";
import { auth } from "@/lib/auth";
import { getSession } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { deleteMedia, saveImage } from "@/lib/storage";

export type ActionResult = { ok: boolean; error?: string; message?: string };

const NOT_SIGNED_IN: ActionResult = { ok: false, error: "Giriş yapmalısınız." };
const INVALID: ActionResult = { ok: false, error: "Geçersiz istek." };

// Better Auth hata kodlarını Türkçe mesaja çevirir.
const AUTH_ERRORS: Record<string, string> = {
  INVALID_PASSWORD: "Mevcut şifre yanlış.",
  PASSWORD_TOO_SHORT: "Şifre en az 8 karakter olmalı.",
  PASSWORD_TOO_LONG: "Şifre en fazla 128 karakter olabilir.",
  CREDENTIAL_ACCOUNT_NOT_FOUND: "Bu hesapta şifre tanımlı değil.",
  SESSION_EXPIRED: "Oturumunuz eski. Çıkış yapıp yeniden giriş yapın.",
  SESSION_NOT_FRESH: "Oturumunuz eski. Çıkış yapıp yeniden giriş yapın.",
  CHANGE_EMAIL_DISABLED: "E-posta değiştirme kapalı.",
  VERIFICATION_EMAIL_NOT_ENABLED: "E-posta doğrulama etkin değil.",
  INVALID_EMAIL: "Geçersiz e-posta adresi.",
};

function authError(e: unknown, fallback: string): ActionResult {
  const body = (e as { body?: { code?: string; message?: string } } | null)?.body;
  const code = body?.code ?? "";
  if (code && AUTH_ERRORS[code]) return { ok: false, error: AUTH_ERRORS[code] };
  if (body?.message === "Email is the same") return { ok: false, error: "Yeni adres mevcut adresinizle aynı." };
  console.error("[hesap]", e);
  return { ok: false, error: fallback };
}

function revalidateAccount() {
  // Başlıktaki okunmamış sayısı ve avatar da güncellensin.
  revalidatePath("/", "layout");
}

async function upsertUserSettings(
  userId: string,
  values: Partial<Omit<typeof schema.userSettings.$inferInsert, "userId" | "updatedAt">>,
) {
  await db
    .insert(schema.userSettings)
    .values({ userId, ...values })
    .onConflictDoUpdate({ target: schema.userSettings.userId, set: { ...values, updatedAt: new Date() } });
}

// ---------- Profil ----------

const profileSchema = z.object({
  name: z.string().trim().min(2, "Ad en az 2 karakter olmalı.").max(50, "Ad en fazla 50 karakter olabilir."),
  bio: z.string().trim().max(500, "Biyografi en fazla 500 karakter olabilir."),
  publicProfile: z.boolean(),
});

export async function updateProfile(input: { name: string; bio: string; publicProfile: boolean }): Promise<ActionResult> {
  const s = await getSession();
  if (!s) return NOT_SIGNED_IN;
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? INVALID.error };
  const { name, bio, publicProfile } = parsed.data;
  await db.update(schema.user).set({ name, updatedAt: new Date() }).where(eq(schema.user.id, s.user.id));
  await upsertUserSettings(s.user.id, { bio, publicProfile });
  revalidateAccount();
  return { ok: true, message: "Profil kaydedildi." };
}

export async function uploadAvatar(formData: FormData): Promise<ActionResult> {
  const s = await getSession();
  if (!s) return NOT_SIGNED_IN;
  const file = formData.get("avatar");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Bir görsel seçin." };
  const { maxUploadMb } = await getSettings();
  const maxBytes = Math.min(maxUploadMb, 5) * 1024 * 1024; // avatar için en fazla 5 MB
  if (file.size > maxBytes) return { ok: false, error: `Dosya çok büyük (en fazla ${Math.round(maxBytes / 1048576)} MB).` };
  let url: string;
  try {
    const saved = await saveImage(new Uint8Array(await file.arrayBuffer()), "avatars", maxBytes);
    url = saved.url;
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Görsel kaydedilemedi." };
  }
  const [current] = await db.select({ image: schema.user.image }).from(schema.user).where(eq(schema.user.id, s.user.id));
  await db.update(schema.user).set({ image: url, updatedAt: new Date() }).where(eq(schema.user.id, s.user.id));
  if (current?.image) await deleteMedia(current.image);
  revalidateAccount();
  return { ok: true, message: "Avatar güncellendi." };
}

export async function removeAvatar(): Promise<ActionResult> {
  const s = await getSession();
  if (!s) return NOT_SIGNED_IN;
  const [current] = await db.select({ image: schema.user.image }).from(schema.user).where(eq(schema.user.id, s.user.id));
  await db.update(schema.user).set({ image: null, updatedAt: new Date() }).where(eq(schema.user.id, s.user.id));
  if (current?.image) await deleteMedia(current.image);
  revalidateAccount();
  return { ok: true, message: "Avatar kaldırıldı." };
}

// ---------- Okuma ve bildirim tercihleri ----------

const readingSchema = z.object({
  defaultDirection: z.enum(["rtl", "ltr", "vertical"]).nullable(),
  theme: z.enum(["system", "light", "dark"]),
});

export async function updateReadingSettings(input: { defaultDirection: string | null; theme: string }): Promise<ActionResult> {
  const s = await getSession();
  if (!s) return NOT_SIGNED_IN;
  const parsed = readingSchema.safeParse(input);
  if (!parsed.success) return INVALID;
  await upsertUserSettings(s.user.id, parsed.data);
  revalidatePath("/hesap/okuma");
  return { ok: true, message: "Okuma ayarları kaydedildi." };
}

const notifyPrefsSchema = z.object({ notifyNewChapter: z.boolean(), notifyReplies: z.boolean() });

export async function updateNotificationPrefs(input: { notifyNewChapter: boolean; notifyReplies: boolean }): Promise<ActionResult> {
  const s = await getSession();
  if (!s) return NOT_SIGNED_IN;
  const parsed = notifyPrefsSchema.safeParse(input);
  if (!parsed.success) return INVALID;
  await upsertUserSettings(s.user.id, parsed.data);
  revalidatePath("/hesap/bildirim-tercihleri");
  return { ok: true, message: "Bildirim tercihleri kaydedildi." };
}

// ---------- Kütüphane ----------

const seriesIdSchema = z.number().int().positive();

export async function setFavoriteNotify(seriesId: number, notify: boolean): Promise<ActionResult> {
  const s = await getSession();
  if (!s) return NOT_SIGNED_IN;
  const id = seriesIdSchema.safeParse(seriesId);
  if (!id.success || typeof notify !== "boolean") return INVALID;
  await db
    .update(schema.favorite)
    .set({ notify })
    .where(and(eq(schema.favorite.userId, s.user.id), eq(schema.favorite.seriesId, id.data)));
  revalidatePath("/hesap/kutuphane");
  return { ok: true, message: notify ? "Yeni bölüm bildirimleri açıldı." : "Yeni bölüm bildirimleri kapatıldı." };
}

export async function removeFavorite(seriesId: number): Promise<ActionResult> {
  const s = await getSession();
  if (!s) return NOT_SIGNED_IN;
  const id = seriesIdSchema.safeParse(seriesId);
  if (!id.success) return INVALID;
  await db.delete(schema.favorite).where(and(eq(schema.favorite.userId, s.user.id), eq(schema.favorite.seriesId, id.data)));
  revalidatePath("/hesap", "layout");
  return { ok: true, message: "Kütüphaneden çıkarıldı." };
}

// ---------- Geçmiş ----------

export async function deleteHistoryItem(chapterId: number): Promise<ActionResult> {
  const s = await getSession();
  if (!s) return NOT_SIGNED_IN;
  const id = seriesIdSchema.safeParse(chapterId);
  if (!id.success) return INVALID;
  await db.delete(schema.readHistory).where(and(eq(schema.readHistory.userId, s.user.id), eq(schema.readHistory.chapterId, id.data)));
  revalidatePath("/hesap", "layout");
  return { ok: true };
}

export async function clearHistory(): Promise<ActionResult> {
  const s = await getSession();
  if (!s) return NOT_SIGNED_IN;
  await db.delete(schema.readHistory).where(eq(schema.readHistory.userId, s.user.id));
  revalidatePath("/hesap", "layout");
  return { ok: true, message: "Okuma geçmişi temizlendi." };
}

// ---------- Bildirimler ----------

const idListSchema = z.array(z.number().int().positive()).min(1).max(500);

export async function markNotificationsRead(ids: number[]): Promise<ActionResult> {
  const s = await getSession();
  if (!s) return NOT_SIGNED_IN;
  const parsed = idListSchema.safeParse(ids);
  if (!parsed.success) return INVALID;
  await db
    .update(schema.notification)
    .set({ readAt: new Date() })
    .where(and(eq(schema.notification.userId, s.user.id), inArray(schema.notification.id, parsed.data), isNull(schema.notification.readAt)));
  revalidateAccount();
  return { ok: true };
}

export async function markAllNotificationsRead(): Promise<ActionResult> {
  const s = await getSession();
  if (!s) return NOT_SIGNED_IN;
  await db
    .update(schema.notification)
    .set({ readAt: new Date() })
    .where(and(eq(schema.notification.userId, s.user.id), isNull(schema.notification.readAt)));
  revalidateAccount();
  return { ok: true, message: "Tüm bildirimler okundu olarak işaretlendi." };
}

export async function deleteNotification(id: number): Promise<ActionResult> {
  const s = await getSession();
  if (!s) return NOT_SIGNED_IN;
  const parsed = seriesIdSchema.safeParse(id);
  if (!parsed.success) return INVALID;
  await db.delete(schema.notification).where(and(eq(schema.notification.userId, s.user.id), eq(schema.notification.id, parsed.data)));
  revalidateAccount();
  return { ok: true };
}

export async function deleteReadNotifications(): Promise<ActionResult> {
  const s = await getSession();
  if (!s) return NOT_SIGNED_IN;
  const read = await db
    .select({ id: schema.notification.id, readAt: schema.notification.readAt })
    .from(schema.notification)
    .where(eq(schema.notification.userId, s.user.id));
  const ids = read.filter((n) => n.readAt).map((n) => n.id);
  if (ids.length) await db.delete(schema.notification).where(and(eq(schema.notification.userId, s.user.id), inArray(schema.notification.id, ids)));
  revalidateAccount();
  return { ok: true, message: "Okunmuş bildirimler silindi." };
}

// ---------- Yorumlar ----------

export async function deleteOwnComment(id: number): Promise<ActionResult> {
  const s = await getSession();
  if (!s) return NOT_SIGNED_IN;
  const parsed = seriesIdSchema.safeParse(id);
  if (!parsed.success) return INVALID;
  // Yanıtlar bozulmasın diye satır silinmez; "deleted" durumuna alınır.
  const res = await db
    .update(schema.comment)
    .set({ status: "deleted" })
    .where(and(eq(schema.comment.id, parsed.data), eq(schema.comment.userId, s.user.id), ne(schema.comment.status, "deleted")))
    .returning({ id: schema.comment.id });
  if (!res.length) return { ok: false, error: "Yorum bulunamadı." };
  revalidatePath("/hesap", "layout");
  return { ok: true, message: "Yorum silindi." };
}

// ---------- Güvenlik ----------

const passwordSchema = z.string().min(8, "Şifre en az 8 karakter olmalı.").max(128, "Şifre en fazla 128 karakter olabilir.");

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Mevcut şifrenizi girin.").max(128),
  newPassword: passwordSchema,
  revokeOtherSessions: z.boolean(),
});

export async function changePassword(input: {
  currentPassword: string;
  newPassword: string;
  revokeOtherSessions: boolean;
}): Promise<ActionResult> {
  const s = await getSession();
  if (!s) return NOT_SIGNED_IN;
  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? INVALID.error };
  try {
    await auth.api.changePassword({ body: parsed.data, headers: await headers() });
  } catch (e) {
    return authError(e, "Şifre değiştirilemedi.");
  }
  revalidatePath("/hesap/guvenlik");
  return { ok: true, message: parsed.data.revokeOtherSessions ? "Şifre değiştirildi; diğer oturumlar kapatıldı." : "Şifre değiştirildi." };
}

const changeEmailSchema = z.object({ newEmail: z.email("Geçerli bir e-posta adresi girin.").max(254) });

export async function changeEmail(input: { newEmail: string }): Promise<ActionResult> {
  const s = await getSession();
  if (!s) return NOT_SIGNED_IN;
  const parsed = changeEmailSchema.safeParse({ newEmail: input?.newEmail?.trim() });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? INVALID.error };
  try {
    await auth.api.changeEmail({
      body: { newEmail: parsed.data.newEmail, callbackURL: "/eposta-dogrula?tur=degisim" },
      headers: await headers(),
    });
  } catch (e) {
    return authError(e, "E-posta değiştirme isteği gönderilemedi.");
  }
  return {
    ok: true,
    message: s.user.emailVerified
      ? "Mevcut adresinize bir onay bağlantısı gönderdik. Onayladıktan sonra yeni adresinizi de doğrulamanız istenecek."
      : "Yeni adresinize bir doğrulama bağlantısı gönderdik.",
  };
}

export async function revokeSession(sessionId: string): Promise<ActionResult> {
  const s = await getSession();
  if (!s) return NOT_SIGNED_IN;
  const parsed = z.string().min(1).max(200).safeParse(sessionId);
  if (!parsed.success) return INVALID;
  if (parsed.data === s.session.id) return { ok: false, error: "Geçerli oturumu kapatmak için çıkış yapın." };
  await db.delete(schema.session).where(and(eq(schema.session.id, parsed.data), eq(schema.session.userId, s.user.id)));
  revalidatePath("/hesap/guvenlik");
  return { ok: true, message: "Oturum kapatıldı." };
}

export async function revokeOtherSessions(): Promise<ActionResult> {
  const s = await getSession();
  if (!s) return NOT_SIGNED_IN;
  await db.delete(schema.session).where(and(eq(schema.session.userId, s.user.id), ne(schema.session.id, s.session.id)));
  revalidatePath("/hesap/guvenlik");
  return { ok: true, message: "Diğer tüm oturumlar kapatıldı." };
}

const deleteAccountSchema = z.object({
  password: z.string().min(1, "Şifrenizi girin.").max(128),
  confirm: z.literal(DELETE_CONFIRM_TEXT, `Onay için "${DELETE_CONFIRM_TEXT}" yazın.`),
});

export async function deleteAccount(input: { password: string; confirm: string }): Promise<ActionResult> {
  const s = await getSession();
  if (!s) return NOT_SIGNED_IN;
  const parsed = deleteAccountSchema.safeParse({ password: input?.password, confirm: input?.confirm?.trim() });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? INVALID.error };
  const [current] = await db.select({ image: schema.user.image }).from(schema.user).where(eq(schema.user.id, s.user.id));
  try {
    await auth.api.deleteUser({ body: { password: parsed.data.password }, headers: await headers() });
  } catch (e) {
    return authError(e, "Hesap silinemedi.");
  }
  // Kullanıcı silindiği için actorId boş bırakılır; kim olduğu meta içinde kalır.
  await audit(null, "user.self_delete", { type: "user", id: s.user.id }, { email: s.user.email, name: s.user.name });
  if (current?.image) await deleteMedia(current.image);
  revalidateAccount();
  return { ok: true, message: "Hesabınız silindi." };
}
