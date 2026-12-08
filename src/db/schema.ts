// Veritabanı şeması (SQLite + Drizzle). Ajanlar bu dosyayı DEĞİŞTİRMEZ; ihtiyaç varsa rapor eder.
import { sql } from "drizzle-orm";
import { index, integer, primaryKey, real, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

const now = sql`(unixepoch() * 1000)`;
const ts = (name: string) => integer(name, { mode: "timestamp_ms" });

// ---------- Better Auth tabloları (+ admin eklentisi alanları) ----------
export const user = sqliteTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: integer("email_verified", { mode: "boolean" }).notNull().default(false),
  image: text("image"),
  createdAt: ts("created_at").notNull().default(now),
  updatedAt: ts("updated_at").notNull().default(now),
  role: text("role").notNull().default("user"), // "user" | "moderator" | "admin"
  banned: integer("banned", { mode: "boolean" }).default(false),
  banReason: text("ban_reason"),
  banExpires: ts("ban_expires"),
});

export const session = sqliteTable("session", {
  id: text("id").primaryKey(),
  expiresAt: ts("expires_at").notNull(),
  token: text("token").notNull().unique(),
  createdAt: ts("created_at").notNull().default(now),
  updatedAt: ts("updated_at").notNull().default(now),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  impersonatedBy: text("impersonated_by"),
});

export const account = sqliteTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: ts("access_token_expires_at"),
  refreshTokenExpiresAt: ts("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: ts("created_at").notNull().default(now),
  updatedAt: ts("updated_at").notNull().default(now),
});

export const verification = sqliteTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: ts("expires_at").notNull(),
  createdAt: ts("created_at").notNull().default(now),
  updatedAt: ts("updated_at").notNull().default(now),
});

// ---------- Uygulama tabloları ----------
export const userSettings = sqliteTable("user_settings", {
  userId: text("user_id").primaryKey().references(() => user.id, { onDelete: "cascade" }),
  bio: text("bio").notNull().default(""),
  publicProfile: integer("public_profile", { mode: "boolean" }).notNull().default(true),
  defaultDirection: text("default_direction"), // null = serinin varsayılanı; "rtl" | "ltr" | "vertical"
  theme: text("theme").notNull().default("system"), // "system" | "light" | "dark"
  notifyNewChapter: integer("notify_new_chapter", { mode: "boolean" }).notNull().default(true),
  notifyReplies: integer("notify_replies", { mode: "boolean" }).notNull().default(true),
  updatedAt: ts("updated_at").notNull().default(now),
});

export const genre = sqliteTable("genre", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
});

export const series = sqliteTable(
  "series",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    altTitles: text("alt_titles").notNull().default(""), // virgülle ayrılmış
    author: text("author").notNull().default(""),
    artist: text("artist").notNull().default(""),
    description: text("description").notNull().default(""),
    status: text("status").notNull().default("ongoing"), // "ongoing" | "completed" | "hiatus" | "cancelled"
    direction: text("direction").notNull().default("rtl"), // "rtl" | "ltr" | "vertical"
    coverUrl: text("cover_url").notNull().default(""),
    published: integer("published", { mode: "boolean" }).notNull().default(false),
    views: integer("views").notNull().default(0),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: ts("created_at").notNull().default(now),
    updatedAt: ts("updated_at").notNull().default(now),
  },
  (t) => [index("series_published_idx").on(t.published)],
);

export const seriesGenre = sqliteTable(
  "series_genre",
  {
    seriesId: integer("series_id").notNull().references(() => series.id, { onDelete: "cascade" }),
    genreId: integer("genre_id").notNull().references(() => genre.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.seriesId, t.genreId] })],
);

export const chapter = sqliteTable(
  "chapter",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    seriesId: integer("series_id").notNull().references(() => series.id, { onDelete: "cascade" }),
    number: real("number").notNull(), // 1, 2, 2.5 ...
    title: text("title").notNull().default(""),
    publishAt: ts("publish_at").notNull().default(now), // gelecekteyse zamanlanmış
    notifiedAt: ts("notified_at"), // takipçilere bildirim gönderildi mi
    views: integer("views").notNull().default(0),
    createdAt: ts("created_at").notNull().default(now),
    updatedAt: ts("updated_at").notNull().default(now),
  },
  (t) => [uniqueIndex("chapter_series_number_uq").on(t.seriesId, t.number)],
);

export const page = sqliteTable(
  "page",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    chapterId: integer("chapter_id").notNull().references(() => chapter.id, { onDelete: "cascade" }),
    position: integer("position").notNull(), // 1 tabanlı sıra
    url: text("url").notNull(), // "/manga/..." (örnek) veya "/media/..." (yükleme)
    width: integer("width"),
    height: integer("height"),
  },
  (t) => [index("page_chapter_idx").on(t.chapterId, t.position)],
);

// Kütüphane / takip: kullanıcının favorileri. notify = yeni bölüm bildirimi.
export const favorite = sqliteTable(
  "favorite",
  {
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    seriesId: integer("series_id").notNull().references(() => series.id, { onDelete: "cascade" }),
    notify: integer("notify", { mode: "boolean" }).notNull().default(true),
    createdAt: ts("created_at").notNull().default(now),
  },
  (t) => [primaryKey({ columns: [t.userId, t.seriesId] })],
);

// Seri başına son okuma konumu (girişli kullanıcı).
export const readingProgress = sqliteTable(
  "reading_progress",
  {
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    seriesId: integer("series_id").notNull().references(() => series.id, { onDelete: "cascade" }),
    chapterId: integer("chapter_id").notNull().references(() => chapter.id, { onDelete: "cascade" }),
    page: integer("page").notNull().default(1),
    updatedAt: ts("updated_at").notNull().default(now),
  },
  (t) => [primaryKey({ columns: [t.userId, t.seriesId] })],
);

// Okuma geçmişi: kullanıcı başına bölüm başına tek satır (son okuma zamanı güncellenir).
export const readHistory = sqliteTable(
  "read_history",
  {
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    chapterId: integer("chapter_id").notNull().references(() => chapter.id, { onDelete: "cascade" }),
    completed: integer("completed", { mode: "boolean" }).notNull().default(false),
    readAt: ts("read_at").notNull().default(now),
  },
  (t) => [primaryKey({ columns: [t.userId, t.chapterId] }), index("history_user_idx").on(t.userId, t.readAt)],
);

export const rating = sqliteTable(
  "rating",
  {
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    seriesId: integer("series_id").notNull().references(() => series.id, { onDelete: "cascade" }),
    score: integer("score").notNull(), // 1..5
    updatedAt: ts("updated_at").notNull().default(now),
  },
  (t) => [primaryKey({ columns: [t.userId, t.seriesId] })],
);

export const comment = sqliteTable(
  "comment",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    seriesId: integer("series_id").notNull().references(() => series.id, { onDelete: "cascade" }),
    chapterId: integer("chapter_id").references(() => chapter.id, { onDelete: "cascade" }), // null = seri yorumu
    parentId: integer("parent_id"), // yanıt ise üst yorum
    body: text("body").notNull(),
    spoiler: integer("spoiler", { mode: "boolean" }).notNull().default(false),
    status: text("status").notNull().default("visible"), // "visible" | "hidden" (moderasyon) | "deleted" (kullanıcı)
    createdAt: ts("created_at").notNull().default(now),
    editedAt: ts("edited_at"),
  },
  (t) => [index("comment_target_idx").on(t.seriesId, t.chapterId, t.createdAt)],
);

export const commentReport = sqliteTable("comment_report", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  commentId: integer("comment_id").notNull().references(() => comment.id, { onDelete: "cascade" }),
  reporterId: text("reporter_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  reason: text("reason").notNull(), // "spam" | "spoiler" | "abuse" | "other"
  note: text("note").notNull().default(""),
  status: text("status").notNull().default("open"), // "open" | "resolved" | "dismissed"
  resolvedBy: text("resolved_by").references(() => user.id, { onDelete: "set null" }),
  resolvedAt: ts("resolved_at"),
  createdAt: ts("created_at").notNull().default(now),
});

export const notification = sqliteTable(
  "notification",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    type: text("type").notNull(), // "new_chapter" | "reply" | "moderation" | "system"
    title: text("title").notNull(),
    body: text("body").notNull().default(""),
    link: text("link").notNull().default(""),
    readAt: ts("read_at"),
    createdAt: ts("created_at").notNull().default(now),
  },
  (t) => [index("notification_user_idx").on(t.userId, t.createdAt)],
);

export const auditLog = sqliteTable(
  "audit_log",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    actorId: text("actor_id").references(() => user.id, { onDelete: "set null" }),
    action: text("action").notNull(), // ör. "series.create", "user.ban"
    targetType: text("target_type").notNull().default(""),
    targetId: text("target_id").notNull().default(""),
    meta: text("meta").notNull().default("{}"), // JSON
    createdAt: ts("created_at").notNull().default(now),
  },
  (t) => [index("audit_created_idx").on(t.createdAt)],
);

export const siteSetting = sqliteTable("site_setting", {
  key: text("key").primaryKey(),
  value: text("value").notNull(), // JSON
  updatedAt: ts("updated_at").notNull().default(now),
});

// Geliştirme posta kutusu: gerçek e-posta yerine buraya yazılır.
export const devMail = sqliteTable("dev_mail", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  to: text("to").notNull(),
  subject: text("subject").notNull(),
  body: text("body").notNull(), // düz metin, bağlantı içerir
  createdAt: ts("created_at").notNull().default(now),
});
