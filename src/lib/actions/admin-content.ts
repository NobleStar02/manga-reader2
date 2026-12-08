"use server";

// Admin içerik aksiyonları: seri, bölüm, sayfa, tür.
// Her aksiyon izni kendisi kontrol eder, girdiyi zod ile doğrular, denetim kaydı yazar ve ilgili yolları yeniler.
// İmza: (prev: ActionResult | null, fd: FormData) => Promise<ActionResult>  (useActionState uyumlu)

import { rmdir } from "node:fs/promises";
import path from "node:path";
import { and, asc, eq, inArray, max, ne } from "drizzle-orm";
import { unzipSync } from "fflate";
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { ActionResult } from "@/components/admin/action-result";
import { DIRECTIONS, SERIES_STATUSES, chapterNo, fromIstanbulInput } from "@/components/admin/content-options";
import { SLUG_RE, slugify } from "@/components/admin/slug";
import { db, schema } from "@/db";
import { audit } from "@/lib/audit";
import { dispatchDueChapterNotifications } from "@/lib/notify";
import { checkPermission, type Permission } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { UPLOAD_ROOT, deleteMedia, saveImage, sniffImage } from "@/lib/storage";

const { series, chapter, page, genre, seriesGenre } = schema;

// ---------- Ortak yardımcılar ----------

type Prev = ActionResult | null;

const fail = (error: string, fieldErrors?: ActionResult["fieldErrors"]): ActionResult => ({ ok: false, error, fieldErrors });
const errMsg = (e: unknown, fallback = "Beklenmeyen bir hata oluştu.") => (e instanceof Error && e.message ? e.message : fallback);

async function guard(perm: Permission) {
  const r = await checkPermission(perm);
  return r.ok ? { ok: true as const, userId: r.session.user.id } : { ok: false as const, result: fail(r.error) };
}

function str(fd: FormData, key: string) {
  const v = fd.get(key);
  return typeof v === "string" ? v : "";
}

function file(fd: FormData, key: string): File | null {
  const v = fd.get(key);
  return v instanceof File && v.size > 0 ? v : null;
}

function files(fd: FormData, key: string): File[] {
  return fd.getAll(key).filter((v): v is File => v instanceof File && v.size > 0);
}

const idSchema = z.coerce.number().int().positive();
function intId(fd: FormData, key = "id") {
  const r = idSchema.safeParse(str(fd, key));
  return r.success ? r.data : null;
}

function zodFail(err: z.ZodError): ActionResult {
  return fail("Lütfen formdaki hataları düzeltin.", z.flattenError(err).fieldErrors as Record<string, string[]>);
}

async function maxUploadBytes() {
  const s = await getSettings();
  return Math.max(1, Number(s.maxUploadMb) || 20) * 1024 * 1024;
}

/** Medya dosyalarını siler ve boşalan klasörleri (ve bir üstünü) kaldırmayı dener. */
async function removeMedia(urls: string[]) {
  const dirs = new Set<string>();
  for (const u of urls) {
    if (!u?.startsWith("/media/")) continue;
    await deleteMedia(u).catch(() => {});
    const rel = path.posix.dirname(u.slice("/media/".length));
    dirs.add(rel);
    dirs.add(path.posix.dirname(rel));
  }
  // Derin klasörler önce.
  for (const d of [...dirs].sort((a, b) => b.length - a.length)) {
    if (!d || d === ".") continue;
    const p = path.resolve(UPLOAD_ROOT, d);
    if (p.startsWith(UPLOAD_ROOT + path.sep)) await rmdir(p).catch(() => {}); // boş değilse dokunmaz
  }
}

function revalidatePublic(slug: string, chapterNumbers: number[] = []) {
  updateTag("series"); // queries.ts içindeki tüm önbellekli katalog verisi bu etiketi taşır
  updateTag(`series:${slug}`);
  revalidatePath("/");
  revalidatePath("/library");
  revalidatePath(`/series/${slug}`);
  for (const n of chapterNumbers) revalidatePath(`/read/${slug}/${chapterNo(n)}`);
}

function revalidateAdmin() {
  revalidatePath("/admin", "layout");
}

async function chapterNumbersOf(seriesId: number) {
  const rows = await db.select({ n: chapter.number }).from(chapter).where(eq(chapter.seriesId, seriesId));
  return rows.map((r) => r.n);
}

// ---------- Seriler ----------

const seriesSchema = z.object({
  title: z.string().trim().min(1, "Başlık zorunludur.").max(200, "Başlık en fazla 200 karakter olabilir."),
  slug: z
    .string()
    .min(1, "Slug zorunludur.")
    .max(80, "Slug en fazla 80 karakter olabilir.")
    .regex(SLUG_RE, "Slug yalnızca küçük harf, rakam ve tire içerebilir."),
  altTitles: z.string().max(1000, "Alternatif adlar çok uzun."),
  author: z.string().trim().max(200, "En fazla 200 karakter."),
  artist: z.string().trim().max(200, "En fazla 200 karakter."),
  description: z.string().trim().max(5000, "Açıklama en fazla 5000 karakter olabilir."),
  status: z.enum(SERIES_STATUSES, "Geçersiz durum."),
  direction: z.enum(DIRECTIONS, "Geçersiz okuma yönü."),
  published: z.boolean(),
  genres: z.array(z.coerce.number().int().positive()).max(50),
});

function parseSeries(fd: FormData) {
  const title = str(fd, "title");
  const rawSlug = str(fd, "slug").trim();
  return seriesSchema.safeParse({
    title,
    // Boş bırakılırsa başlıktan üretilir; girilen değer de normalize edilir.
    slug: slugify(rawSlug || title),
    altTitles: str(fd, "altTitles")
      .split(/[,\n]/)
      .map((s) => s.trim())
      .filter(Boolean)
      .join(", "),
    author: str(fd, "author"),
    artist: str(fd, "artist"),
    description: str(fd, "description"),
    status: str(fd, "status"),
    direction: str(fd, "direction"),
    published: fd.get("published") === "on",
    genres: fd.getAll("genres").map(String),
  });
}

async function slugTaken(slug: string, exceptId?: number) {
  const rows = await db
    .select({ id: series.id })
    .from(series)
    .where(exceptId ? and(eq(series.slug, slug), ne(series.id, exceptId)) : eq(series.slug, slug))
    .limit(1);
  return rows.length > 0;
}

async function existingGenreIds(ids: number[]) {
  if (!ids.length) return [];
  const rows = await db.select({ id: genre.id }).from(genre).where(inArray(genre.id, ids));
  return rows.map((r) => r.id);
}

async function saveCover(f: File, slug: string) {
  const buf = new Uint8Array(await f.arrayBuffer());
  return (await saveImage(buf, `covers/${slug}`, await maxUploadBytes())).url;
}

export async function createSeries(_prev: Prev, fd: FormData): Promise<ActionResult> {
  const g = await guard("content.manage");
  if (!g.ok) return g.result;
  const parsed = parseSeries(fd);
  if (!parsed.success) return zodFail(parsed.error);
  const d = parsed.data;
  if (await slugTaken(d.slug)) return fail("Bu slug zaten kullanılıyor.", { slug: ["Bu slug zaten kullanılıyor."] });

  let coverUrl = "";
  const cover = file(fd, "cover");
  if (cover) {
    try {
      coverUrl = await saveCover(cover, d.slug);
    } catch (e) {
      const m = errMsg(e, "Kapak yüklenemedi.");
      return fail(m, { cover: [m] });
    }
  }

  let id: number;
  try {
    const [row] = await db
      .insert(series)
      .values({
        slug: d.slug,
        title: d.title,
        altTitles: d.altTitles,
        author: d.author,
        artist: d.artist,
        description: d.description,
        status: d.status,
        direction: d.direction,
        coverUrl,
        published: d.published,
        createdBy: g.userId,
      })
      .returning({ id: series.id });
    id = row.id;
  } catch (e) {
    if (coverUrl) await removeMedia([coverUrl]);
    return fail(errMsg(e, "Seri kaydedilemedi."));
  }

  const genreIds = await existingGenreIds(d.genres);
  if (genreIds.length) await db.insert(seriesGenre).values(genreIds.map((genreId) => ({ seriesId: id, genreId })));

  await audit(g.userId, "series.create", { type: "series", id }, { title: d.title, slug: d.slug, published: d.published });
  revalidatePublic(d.slug);
  revalidateAdmin();
  redirect(`/admin/seriler/${id}?kaydedildi=1`);
}

export async function updateSeries(_prev: Prev, fd: FormData): Promise<ActionResult> {
  const g = await guard("content.manage");
  if (!g.ok) return g.result;
  const id = intId(fd);
  if (!id) return fail("Geçersiz seri.");
  const [current] = await db.select().from(series).where(eq(series.id, id));
  if (!current) return fail("Seri bulunamadı.");
  const parsed = parseSeries(fd);
  if (!parsed.success) return zodFail(parsed.error);
  const d = parsed.data;
  if (await slugTaken(d.slug, id)) return fail("Bu slug zaten kullanılıyor.", { slug: ["Bu slug zaten kullanılıyor."] });

  let coverUrl = current.coverUrl;
  let oldCover: string | null = null;
  const cover = file(fd, "cover");
  if (cover) {
    try {
      coverUrl = await saveCover(cover, d.slug);
      oldCover = current.coverUrl;
    } catch (e) {
      const m = errMsg(e, "Kapak yüklenemedi.");
      return fail(m, { cover: [m] });
    }
  } else if (fd.get("removeCover") === "on") {
    coverUrl = "";
    oldCover = current.coverUrl;
  }

  try {
    await db
      .update(series)
      .set({
        slug: d.slug,
        title: d.title,
        altTitles: d.altTitles,
        author: d.author,
        artist: d.artist,
        description: d.description,
        status: d.status,
        direction: d.direction,
        coverUrl,
        published: d.published,
        updatedAt: new Date(),
      })
      .where(eq(series.id, id));
  } catch (e) {
    if (cover && coverUrl) await removeMedia([coverUrl]);
    return fail(errMsg(e, "Seri kaydedilemedi."));
  }
  if (oldCover && oldCover !== coverUrl) await removeMedia([oldCover]);

  const genreIds = await existingGenreIds(d.genres);
  await db.delete(seriesGenre).where(eq(seriesGenre.seriesId, id));
  if (genreIds.length) await db.insert(seriesGenre).values(genreIds.map((genreId) => ({ seriesId: id, genreId })));

  const changed = (["slug", "title", "status", "direction", "published"] as const).filter((k) => current[k] !== d[k]);
  await audit(g.userId, "series.update", { type: "series", id }, { title: d.title, slug: d.slug, changed, coverReplaced: !!cover });

  if (d.published) await dispatchDueChapterNotifications();
  const numbers = await chapterNumbersOf(id);
  revalidatePublic(d.slug, numbers);
  if (current.slug !== d.slug) revalidatePublic(current.slug, numbers);
  revalidateAdmin();
  return { ok: true, message: "Seri kaydedildi." };
}

export async function deleteSeries(_prev: Prev, fd: FormData): Promise<ActionResult> {
  const g = await guard("content.delete");
  if (!g.ok) return g.result;
  const id = intId(fd);
  if (!id) return fail("Geçersiz seri.");
  const [s] = await db.select().from(series).where(eq(series.id, id));
  if (!s) return fail("Seri bulunamadı.");

  const pages = await db
    .select({ url: page.url })
    .from(page)
    .innerJoin(chapter, eq(page.chapterId, chapter.id))
    .where(eq(chapter.seriesId, id));
  const numbers = await chapterNumbersOf(id);

  await db.delete(series).where(eq(series.id, id)); // bölüm, sayfa, tür bağları vb. cascade ile silinir
  await removeMedia([s.coverUrl, ...pages.map((p) => p.url)]);

  await audit(g.userId, "series.delete", { type: "series", id }, { title: s.title, slug: s.slug, chapters: numbers.length, pages: pages.length });
  revalidatePublic(s.slug, numbers);
  revalidateAdmin();
  redirect("/admin/seriler?silindi=1");
}

// ---------- Bölümler ve sayfalar ----------

const chapterSchema = z.object({
  number: z.coerce
    .number("Bölüm numarası bir sayı olmalıdır.")
    .finite("Bölüm numarası bir sayı olmalıdır.")
    .min(0, "Bölüm numarası 0 veya daha büyük olmalıdır.")
    .max(100000, "Bölüm numarası çok büyük.")
    .refine((n) => Math.round(n * 1000) === n * 1000, "En fazla 3 ondalık basamak kullanın."),
  title: z.string().trim().max(200, "Başlık en fazla 200 karakter olabilir."),
  publishAt: z.date("Geçerli bir yayın zamanı girin."),
});

function parseChapter(fd: FormData) {
  const rawNo = str(fd, "number").trim().replace(",", ".");
  const rawAt = str(fd, "publishAt").trim();
  return chapterSchema.safeParse({
    number: rawNo === "" ? undefined : rawNo,
    title: str(fd, "title"),
    publishAt: rawAt === "" ? new Date() : (fromIstanbulInput(rawAt) ?? undefined),
  });
}

async function numberTaken(seriesId: number, n: number, exceptId?: number) {
  const cond = and(eq(chapter.seriesId, seriesId), eq(chapter.number, n), exceptId ? ne(chapter.id, exceptId) : undefined);
  return (await db.select({ id: chapter.id }).from(chapter).where(cond).limit(1)).length > 0;
}

const IMAGE_EXT = /\.(jpe?g|png|webp|gif)$/i;
const MAX_PAGES_PER_UPLOAD = 1000;
const MAX_TOTAL_UNZIPPED = 1024 * 1024 * 1024; // 1 GB
const collator = new Intl.Collator("tr", { numeric: true, sensitivity: "base" });

type Img = { name: string; data: Uint8Array };

function isZip(buf: Uint8Array, name: string) {
  return /\.(cbz|zip)$/i.test(name) || (buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04);
}

/** Yüklenen görselleri ve CBZ/ZIP içeriğini toplar, doğrular ve dosya adına göre doğal sıralar. */
async function collectImages(uploads: File[], maxBytes: number): Promise<Img[]> {
  const out: Img[] = [];
  let total = 0;
  for (const f of uploads) {
    const buf = new Uint8Array(await f.arrayBuffer());
    if (isZip(buf, f.name)) {
      let entries: Record<string, Uint8Array>;
      try {
        entries = unzipSync(buf, {
          filter: (e) => {
            const parts = e.name.split("/");
            const base = parts[parts.length - 1];
            if (!base || !IMAGE_EXT.test(base)) return false;
            if (parts.some((p) => p === "__MACOSX" || p.startsWith("."))) return false;
            if (e.originalSize > maxBytes) throw new Error(`"${e.name}" çok büyük (en fazla ${Math.round(maxBytes / 1048576)} MB).`);
            total += e.originalSize;
            if (total > MAX_TOTAL_UNZIPPED) throw new Error("Arşivin açılmış boyutu çok büyük.");
            return true;
          },
        });
      } catch (e) {
        throw new Error(e instanceof Error && e.message.includes("büyük") ? e.message : `"${f.name}" arşivi açılamadı.`);
      }
      for (const [name, data] of Object.entries(entries)) out.push({ name: `${f.name}/${name}`, data });
    } else {
      out.push({ name: f.name, data: buf });
    }
    if (out.length > MAX_PAGES_PER_UPLOAD) throw new Error(`Tek seferde en fazla ${MAX_PAGES_PER_UPLOAD} sayfa yüklenebilir.`);
  }
  for (const img of out) {
    const shortName = img.name.split("/").pop();
    if (img.data.byteLength > maxBytes) throw new Error(`"${shortName}" çok büyük (en fazla ${Math.round(maxBytes / 1048576)} MB).`);
    if (!sniffImage(img.data)) throw new Error(`"${shortName}" geçerli bir görsel değil (JPEG, PNG, WebP veya GIF).`);
  }
  return out.sort((a, b) => collator.compare(a.name, b.name));
}

/** Görselleri kaydeder ve sayfa satırlarını ekler. Hata olursa kaydedilen dosyalar geri silinir. */
async function storePages(chapterId: number, seriesSlug: string, images: Img[], startPosition: number, maxBytes: number) {
  const saved: { url: string; width: number | null; height: number | null }[] = [];
  try {
    for (const img of images) {
      const r = await saveImage(img.data, `chapters/${seriesSlug}/${chapterId}`, maxBytes);
      saved.push({ url: r.url, width: r.width, height: r.height });
    }
    if (saved.length) {
      await db.insert(page).values(saved.map((s, i) => ({ chapterId, position: startPosition + i, url: s.url, width: s.width, height: s.height })));
    }
  } catch (e) {
    await removeMedia(saved.map((s) => s.url));
    throw e;
  }
  return saved.length;
}

async function loadChapter(chapterId: number) {
  const [row] = await db
    .select({ chapter, slug: series.slug, seriesTitle: series.title })
    .from(chapter)
    .innerJoin(series, eq(chapter.seriesId, series.id))
    .where(eq(chapter.id, chapterId));
  return row ?? null;
}

async function touchChapter(chapterId: number) {
  await db.update(chapter).set({ updatedAt: new Date() }).where(eq(chapter.id, chapterId));
}

function revalidateChapter(slug: string, seriesId: number, chapterId: number, numbers: number[]) {
  revalidatePublic(slug, numbers);
  revalidatePath(`/admin/seriler/${seriesId}/bolumler`);
  revalidatePath(`/admin/seriler/${seriesId}/bolumler/${chapterId}`);
  revalidatePath("/admin");
}

export async function createChapter(_prev: Prev, fd: FormData): Promise<ActionResult> {
  const g = await guard("content.manage");
  if (!g.ok) return g.result;
  const seriesId = intId(fd, "seriesId");
  if (!seriesId) return fail("Geçersiz seri.");
  const [s] = await db.select({ id: series.id, slug: series.slug }).from(series).where(eq(series.id, seriesId));
  if (!s) return fail("Seri bulunamadı.");
  const parsed = parseChapter(fd);
  if (!parsed.success) return zodFail(parsed.error);
  const d = parsed.data;
  if (await numberTaken(seriesId, d.number)) return fail("Bu numarada bir bölüm zaten var.", { number: ["Bu numarada bir bölüm zaten var."] });

  const maxBytes = await maxUploadBytes();
  let images: Img[];
  try {
    images = await collectImages([...files(fd, "pages"), ...files(fd, "archive")], maxBytes);
  } catch (e) {
    const m = errMsg(e, "Sayfalar okunamadı.");
    return fail(m, { pages: [m] });
  }

  let chapterId: number;
  try {
    const [row] = await db
      .insert(chapter)
      .values({ seriesId, number: d.number, title: d.title, publishAt: d.publishAt })
      .returning({ id: chapter.id });
    chapterId = row.id;
  } catch (e) {
    return fail(errMsg(e, "Bölüm kaydedilemedi."));
  }

  let count = 0;
  try {
    count = await storePages(chapterId, s.slug, images, 1, maxBytes);
  } catch (e) {
    await db.delete(chapter).where(eq(chapter.id, chapterId));
    const m = errMsg(e, "Sayfalar kaydedilemedi.");
    return fail(m, { pages: [m] });
  }

  await db.update(series).set({ updatedAt: new Date() }).where(eq(series.id, seriesId));
  await audit(g.userId, "chapter.create", { type: "chapter", id: chapterId }, { seriesId, slug: s.slug, number: d.number, pages: count, publishAt: d.publishAt.toISOString() });
  if (d.publishAt.getTime() <= Date.now()) await dispatchDueChapterNotifications();
  revalidateChapter(s.slug, seriesId, chapterId, [d.number]);
  redirect(`/admin/seriler/${seriesId}/bolumler/${chapterId}?kaydedildi=1`);
}

export async function updateChapter(_prev: Prev, fd: FormData): Promise<ActionResult> {
  const g = await guard("content.manage");
  if (!g.ok) return g.result;
  const id = intId(fd);
  if (!id) return fail("Geçersiz bölüm.");
  const cur = await loadChapter(id);
  if (!cur) return fail("Bölüm bulunamadı.");
  const parsed = parseChapter(fd);
  if (!parsed.success) return zodFail(parsed.error);
  const d = parsed.data;
  if (await numberTaken(cur.chapter.seriesId, d.number, id)) return fail("Bu numarada bir bölüm zaten var.", { number: ["Bu numarada bir bölüm zaten var."] });

  await db.update(chapter).set({ number: d.number, title: d.title, publishAt: d.publishAt, updatedAt: new Date() }).where(eq(chapter.id, id));
  await audit(g.userId, "chapter.update", { type: "chapter", id }, {
    seriesId: cur.chapter.seriesId,
    number: d.number,
    previousNumber: cur.chapter.number !== d.number ? cur.chapter.number : undefined,
    publishAt: d.publishAt.toISOString(),
  });
  if (d.publishAt.getTime() <= Date.now()) await dispatchDueChapterNotifications();
  revalidateChapter(cur.slug, cur.chapter.seriesId, id, [d.number, cur.chapter.number]);
  return { ok: true, message: "Bölüm kaydedildi." };
}

export async function deleteChapter(_prev: Prev, fd: FormData): Promise<ActionResult> {
  const g = await guard("content.delete");
  if (!g.ok) return g.result;
  const id = intId(fd);
  if (!id) return fail("Geçersiz bölüm.");
  const cur = await loadChapter(id);
  if (!cur) return fail("Bölüm bulunamadı.");
  const pages = await db.select({ url: page.url }).from(page).where(eq(page.chapterId, id));
  await db.delete(chapter).where(eq(chapter.id, id));
  await removeMedia(pages.map((p) => p.url));
  await audit(g.userId, "chapter.delete", { type: "chapter", id }, { seriesId: cur.chapter.seriesId, slug: cur.slug, number: cur.chapter.number, pages: pages.length });
  revalidateChapter(cur.slug, cur.chapter.seriesId, id, [cur.chapter.number]);
  redirect(`/admin/seriler/${cur.chapter.seriesId}/bolumler?silindi=1`);
}

export async function appendPages(_prev: Prev, fd: FormData): Promise<ActionResult> {
  const g = await guard("content.manage");
  if (!g.ok) return g.result;
  const id = intId(fd, "chapterId");
  if (!id) return fail("Geçersiz bölüm.");
  const cur = await loadChapter(id);
  if (!cur) return fail("Bölüm bulunamadı.");
  const uploads = [...files(fd, "pages"), ...files(fd, "archive")];
  if (!uploads.length) return fail("Yüklenecek dosya seçin.", { pages: ["Yüklenecek dosya seçin."] });

  const maxBytes = await maxUploadBytes();
  let count: number;
  try {
    const images = await collectImages(uploads, maxBytes);
    if (!images.length) throw new Error("Yüklenen dosyalarda görsel bulunamadı.");
    const [{ last }] = await db.select({ last: max(page.position) }).from(page).where(eq(page.chapterId, id));
    count = await storePages(id, cur.slug, images, (last ?? 0) + 1, maxBytes);
  } catch (e) {
    const m = errMsg(e, "Sayfalar kaydedilemedi.");
    return fail(m, { pages: [m] });
  }
  await touchChapter(id);
  await audit(g.userId, "page.append", { type: "chapter", id }, { seriesId: cur.chapter.seriesId, number: cur.chapter.number, count });
  revalidateChapter(cur.slug, cur.chapter.seriesId, id, [cur.chapter.number]);
  return { ok: true, message: `${count} sayfa eklendi.` };
}

async function loadPage(pageId: number) {
  const [row] = await db.select().from(page).where(eq(page.id, pageId));
  if (!row) return null;
  const cur = await loadChapter(row.chapterId);
  return cur ? { page: row, ...cur } : null;
}

/** Sayfaları verilen id sırasına göre 1..n olarak yeniden numaralar (listede olmayanlar sona). */
async function applyOrder(chapterId: number, orderedIds: number[]) {
  const rows = await db.select({ id: page.id, position: page.position }).from(page).where(eq(page.chapterId, chapterId)).orderBy(asc(page.position), asc(page.id));
  const known = new Set(rows.map((r) => r.id));
  const ids = [...new Set(orderedIds.filter((i) => known.has(i)))];
  for (const r of rows) if (!ids.includes(r.id)) ids.push(r.id);
  const posOf = new Map(rows.map((r) => [r.id, r.position]));
  for (let i = 0; i < ids.length; i++) {
    if (posOf.get(ids[i]) !== i + 1) await db.update(page).set({ position: i + 1 }).where(eq(page.id, ids[i]));
  }
}

async function orderedPageIds(chapterId: number) {
  const rows = await db.select({ id: page.id }).from(page).where(eq(page.chapterId, chapterId)).orderBy(asc(page.position), asc(page.id));
  return rows.map((r) => r.id);
}

export async function movePage(_prev: Prev, fd: FormData): Promise<ActionResult> {
  const g = await guard("content.manage");
  if (!g.ok) return g.result;
  const id = intId(fd, "pageId");
  const dir = str(fd, "dir");
  if (!id || (dir !== "up" && dir !== "down")) return fail("Geçersiz istek.");
  const p = await loadPage(id);
  if (!p) return fail("Sayfa bulunamadı.");
  const ids = await orderedPageIds(p.page.chapterId);
  const i = ids.indexOf(id);
  const j = dir === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= ids.length) return { ok: true };
  [ids[i], ids[j]] = [ids[j], ids[i]];
  await applyOrder(p.page.chapterId, ids);
  await touchChapter(p.page.chapterId);
  await audit(g.userId, "page.reorder", { type: "page", id }, { chapterId: p.page.chapterId, from: i + 1, to: j + 1 });
  revalidateChapter(p.slug, p.chapter.seriesId, p.page.chapterId, [p.chapter.number]);
  return { ok: true, message: `Sayfa ${j + 1}. sıraya taşındı.` };
}

/** Sürükle-bırak gibi toplu sıralama için: fd.chapterId ve fd.order = "id1,id2,..." */
export async function reorderPages(_prev: Prev, fd: FormData): Promise<ActionResult> {
  const g = await guard("content.manage");
  if (!g.ok) return g.result;
  const chapterId = intId(fd, "chapterId");
  if (!chapterId) return fail("Geçersiz bölüm.");
  const cur = await loadChapter(chapterId);
  if (!cur) return fail("Bölüm bulunamadı.");
  const order = str(fd, "order")
    .split(",")
    .map((s) => Number(s))
    .filter((n) => Number.isInteger(n) && n > 0);
  await applyOrder(chapterId, order);
  await touchChapter(chapterId);
  await audit(g.userId, "page.reorder", { type: "chapter", id: chapterId }, { order });
  revalidateChapter(cur.slug, cur.chapter.seriesId, chapterId, [cur.chapter.number]);
  return { ok: true, message: "Sayfa sırası kaydedildi." };
}

export async function deletePage(_prev: Prev, fd: FormData): Promise<ActionResult> {
  const g = await guard("content.manage");
  if (!g.ok) return g.result;
  const id = intId(fd, "pageId");
  if (!id) return fail("Geçersiz sayfa.");
  const p = await loadPage(id);
  if (!p) return fail("Sayfa bulunamadı.");
  await db.delete(page).where(eq(page.id, id));
  await applyOrder(p.page.chapterId, await orderedPageIds(p.page.chapterId));
  await removeMedia([p.page.url]);
  await touchChapter(p.page.chapterId);
  await audit(g.userId, "page.delete", { type: "page", id }, { chapterId: p.page.chapterId, position: p.page.position, url: p.page.url });
  revalidateChapter(p.slug, p.chapter.seriesId, p.page.chapterId, [p.chapter.number]);
  return { ok: true, message: "Sayfa silindi." };
}

export async function replacePage(_prev: Prev, fd: FormData): Promise<ActionResult> {
  const g = await guard("content.manage");
  if (!g.ok) return g.result;
  const id = intId(fd, "pageId");
  if (!id) return fail("Geçersiz sayfa.");
  const f = file(fd, "file");
  if (!f) return fail("Yeni görseli seçin.", { file: ["Yeni görseli seçin."] });
  const p = await loadPage(id);
  if (!p) return fail("Sayfa bulunamadı.");
  let saved: Awaited<ReturnType<typeof saveImage>>;
  try {
    saved = await saveImage(new Uint8Array(await f.arrayBuffer()), `chapters/${p.slug}/${p.page.chapterId}`, await maxUploadBytes());
  } catch (e) {
    const m = errMsg(e, "Görsel kaydedilemedi.");
    return fail(m, { file: [m] });
  }
  await db.update(page).set({ url: saved.url, width: saved.width, height: saved.height }).where(eq(page.id, id));
  await removeMedia([p.page.url]);
  await touchChapter(p.page.chapterId);
  await audit(g.userId, "page.replace", { type: "page", id }, { chapterId: p.page.chapterId, position: p.page.position, oldUrl: p.page.url, url: saved.url });
  revalidateChapter(p.slug, p.chapter.seriesId, p.page.chapterId, [p.chapter.number]);
  return { ok: true, message: `Sayfa ${p.page.position} değiştirildi.` };
}

// ---------- Türler ----------

const genreName = z.string().trim().min(1, "Tür adı zorunludur.").max(50, "Tür adı en fazla 50 karakter olabilir.");

async function genreSlugTaken(slug: string, exceptId?: number) {
  const rows = await db
    .select({ id: genre.id })
    .from(genre)
    .where(exceptId ? and(eq(genre.slug, slug), ne(genre.id, exceptId)) : eq(genre.slug, slug))
    .limit(1);
  return rows.length > 0;
}

function revalidateGenres() {
  updateTag("genres");
  updateTag("series");
  revalidatePath("/");
  revalidatePath("/series/[slug]", "page");
  revalidatePath("/admin/turler");
  revalidatePath("/admin/seriler", "layout");
}

export async function createGenre(_prev: Prev, fd: FormData): Promise<ActionResult> {
  const g = await guard("content.manage");
  if (!g.ok) return g.result;
  const r = genreName.safeParse(str(fd, "name"));
  if (!r.success) return fail(r.error.issues[0].message, { name: [r.error.issues[0].message] });
  const slug = slugify(r.data);
  if (!slug) return fail("Bu addan geçerli bir slug üretilemedi.", { name: ["Harf veya rakam içeren bir ad girin."] });
  if (await genreSlugTaken(slug)) return fail("Bu tür zaten var.", { name: ["Bu tür zaten var."] });
  const [row] = await db.insert(genre).values({ name: r.data, slug }).returning({ id: genre.id });
  await audit(g.userId, "genre.create", { type: "genre", id: row.id }, { name: r.data, slug });
  revalidateGenres();
  return { ok: true, message: `"${r.data}" eklendi.` };
}

export async function renameGenre(_prev: Prev, fd: FormData): Promise<ActionResult> {
  const g = await guard("content.manage");
  if (!g.ok) return g.result;
  const id = intId(fd);
  if (!id) return fail("Geçersiz tür.");
  const r = genreName.safeParse(str(fd, "name"));
  if (!r.success) return fail(r.error.issues[0].message, { name: [r.error.issues[0].message] });
  const [cur] = await db.select().from(genre).where(eq(genre.id, id));
  if (!cur) return fail("Tür bulunamadı.");
  const slug = slugify(r.data);
  if (!slug) return fail("Bu addan geçerli bir slug üretilemedi.", { name: ["Harf veya rakam içeren bir ad girin."] });
  if (await genreSlugTaken(slug, id)) return fail("Bu adla bir tür zaten var.", { name: ["Bu adla bir tür zaten var."] });
  await db.update(genre).set({ name: r.data, slug }).where(eq(genre.id, id));
  await audit(g.userId, "genre.update", { type: "genre", id }, { from: cur.name, to: r.data, slug });
  revalidateGenres();
  return { ok: true, message: "Tür güncellendi." };
}

export async function deleteGenre(_prev: Prev, fd: FormData): Promise<ActionResult> {
  const g = await guard("content.delete");
  if (!g.ok) return g.result;
  const id = intId(fd);
  if (!id) return fail("Geçersiz tür.");
  const [cur] = await db.select().from(genre).where(eq(genre.id, id));
  if (!cur) return fail("Tür bulunamadı.");
  const used = await db.$count(seriesGenre, eq(seriesGenre.genreId, id));
  await db.delete(genre).where(eq(genre.id, id)); // series_genre cascade
  await audit(g.userId, "genre.delete", { type: "genre", id }, { name: cur.name, slug: cur.slug, usedBy: used });
  revalidateGenres();
  return { ok: true, message: `"${cur.name}" silindi.` };
}
