// Ortak (istemci + sunucu) tipler, yardımcılar ve yollar.
// Veri artık veritabanından gelir: sunucu tarafı okumalar `src/lib/queries.ts` içindedir.

export type ReadingDirection = "rtl" | "ltr" | "vertical";
export type SeriesStatus = "ongoing" | "completed" | "hiatus" | "cancelled";

export const DIRECTIONS: readonly ReadingDirection[] = ["rtl", "ltr", "vertical"];
export const SERIES_STATUSES: readonly SeriesStatus[] = ["ongoing", "completed", "hiatus", "cancelled"];

export const STATUS_LABELS: Record<SeriesStatus, string> = {
  ongoing: "Devam ediyor",
  completed: "Tamamlandı",
  hiatus: "Ara verildi",
  cancelled: "İptal edildi",
};

export function asDirection(v: unknown): ReadingDirection | null {
  return DIRECTIONS.includes(v as ReadingDirection) ? (v as ReadingDirection) : null;
}

export function asStatus(v: unknown): SeriesStatus {
  return SERIES_STATUSES.includes(v as SeriesStatus) ? (v as SeriesStatus) : "ongoing";
}

export interface GenreRef {
  slug: string;
  name: string;
}

/** Liste/kart görünümü için seri özeti (yalnızca yayınlanmış seriler ve görünür bölümler). */
export interface SeriesSummary {
  id: number;
  slug: string;
  title: string;
  altTitles: string[];
  author: string;
  artist: string;
  description: string;
  status: SeriesStatus;
  direction: ReadingDirection;
  cover: string;
  genres: GenreRef[];
  views: number;
  ratingAvg: number | null;
  ratingCount: number;
  chapterCount: number;
  /** Son görünür bölümün yayın zamanı (ms); bölüm yoksa serinin oluşturulma zamanı. */
  updatedAt: number;
}

export type SortKey = "guncel" | "populer" | "puan" | "az";
export const SORT_LABELS: Record<SortKey, string> = {
  guncel: "Güncel",
  populer: "Popüler",
  puan: "Puan",
  az: "A–Z",
};

export interface SeriesFilter {
  query?: string;
  genre?: string; // tür slug'ı
  status?: SeriesStatus;
  sort?: SortKey;
}

function norm(s: string) {
  return s.toLocaleLowerCase("tr");
}

/** Arama + tür + durum filtresi + sıralama. Hem sunucuda hem istemcide çalışır (Türkçe harf duyarlı). */
export function filterSeries(list: SeriesSummary[], f: SeriesFilter): SeriesSummary[] {
  const q = norm((f.query ?? "").trim());
  const out = list.filter(
    (s) =>
      (!q ||
        norm(s.title).includes(q) ||
        s.altTitles.some((a) => norm(a).includes(q)) ||
        norm(s.author).includes(q) ||
        norm(s.description).includes(q)) &&
      (!f.genre || s.genres.some((g) => g.slug === f.genre)) &&
      (!f.status || s.status === f.status),
  );
  const byTitle = (a: SeriesSummary, b: SeriesSummary) => a.title.localeCompare(b.title, "tr");
  switch (f.sort ?? "guncel") {
    case "populer":
      return out.sort((a, b) => b.views - a.views || byTitle(a, b));
    case "puan":
      return out.sort(
        (a, b) => (b.ratingAvg ?? 0) - (a.ratingAvg ?? 0) || b.ratingCount - a.ratingCount || byTitle(a, b),
      );
    case "az":
      return out.sort(byTitle);
    default:
      return out.sort((a, b) => b.updatedAt - a.updatedAt || byTitle(a, b));
  }
}

/** 2.5 → "2,5" (Türkçe ondalık). */
export function formatChapterNumber(n: number): string {
  return Number.isInteger(n) ? String(n) : String(n).replace(".", ",");
}

// --- Okuma ilerlemesi (misafir: localStorage) ---
export interface Progress {
  slug: string;
  chapter: number;
  page: number; // 1 tabanlı
  updatedAt: number;
}

export const PROGRESS_KEY = "manga-reader:progress"; // localStorage: Record<slug, Progress>
export const SETTINGS_KEY = "manga-reader:settings"; // localStorage: { direction?: ReadingDirection }

// Yollar
export const routes = {
  home: () => "/",
  series: (slug: string) => `/series/${slug}`,
  read: (slug: string, chapter: number, page = 1) => `/read/${slug}/${chapter}?page=${page}`,
  library: () => "/library",
  login: (next: string) => `/giris?next=${encodeURIComponent(next)}`,
  profile: (userId: string) => `/u/${userId}`,
};
