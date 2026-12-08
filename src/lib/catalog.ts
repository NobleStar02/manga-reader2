// Ortak veri sözleşmesi. Tüm ekranlar yalnızca bu modülü kullanır.
// İçerik: scripts/gen-sample.mjs ile üretilen özgün, telifsiz örnek sayfalar.

export type ReadingDirection = "rtl" | "ltr" | "vertical";

export interface Chapter {
  number: number;
  title: string;
  pages: string[]; // public/ altındaki yollar, ör. "/manga/yildiz-yolu/1/1.svg"
}

export interface Series {
  slug: string;
  title: string;
  author: string;
  description: string;
  genres: string[];
  status: "ongoing" | "completed";
  direction: ReadingDirection; // varsayılan okuma yönü
  cover: string;
  chapters: Chapter[];
}

const PAGES = 8;

function chapters(slug: string, titles: string[]): Chapter[] {
  return titles.map((title, i) => ({
    number: i + 1,
    title,
    pages: Array.from({ length: PAGES }, (_, p) => `/manga/${slug}/${i + 1}/${p + 1}.svg`),
  }));
}

const SERIES: Series[] = [
  {
    slug: "yildiz-yolu",
    title: "Yıldız Yolu",
    author: "Örnek Yazar",
    description: "Uzak bir gezegende kaybolan haritayı arayan iki kaşifin hikâyesi.",
    genres: ["Macera", "Bilim Kurgu"],
    status: "ongoing",
    direction: "rtl",
    cover: "/manga/yildiz-yolu/cover.svg",
    chapters: chapters("yildiz-yolu", ["Kalkış", "Toz Fırtınası", "Eski Kule"]),
  },
  {
    slug: "demir-bahce",
    title: "Demir Bahçe",
    author: "Örnek Yazar",
    description: "Makinelerin çiçek yetiştirdiği bir şehirde küçük bir tamircinin günlüğü.",
    genres: ["Dram", "Gündelik Yaşam"],
    status: "completed",
    direction: "rtl",
    cover: "/manga/demir-bahce/cover.svg",
    chapters: chapters("demir-bahce", ["Pas", "İlk Filiz"]),
  },
  {
    slug: "sessiz-liman",
    title: "Sessiz Liman",
    author: "Örnek Yazar",
    description: "Sisli bir liman kasabasında kaybolan gemilerin sırrı. Dikey (webtoon) formatında.",
    genres: ["Gizem"],
    status: "ongoing",
    direction: "vertical",
    cover: "/manga/sessiz-liman/cover.svg",
    chapters: chapters("sessiz-liman", ["Sis", "Fener"]),
  },
];

export function getAllSeries(): Series[] {
  return SERIES;
}

export function getSeries(slug: string): Series | undefined {
  return SERIES.find((s) => s.slug === slug);
}

export function getChapter(slug: string, number: number): Chapter | undefined {
  return getSeries(slug)?.chapters.find((c) => c.number === number);
}

export function getAllGenres(): string[] {
  return [...new Set(SERIES.flatMap((s) => s.genres))].sort((a, b) => a.localeCompare(b, "tr"));
}

export function searchSeries(query: string, genre?: string): Series[] {
  const q = query.trim().toLocaleLowerCase("tr");
  return SERIES.filter(
    (s) =>
      (!q || s.title.toLocaleLowerCase("tr").includes(q) || s.description.toLocaleLowerCase("tr").includes(q)) &&
      (!genre || s.genres.includes(genre)),
  );
}

// --- Okuma ilerlemesi (yalnızca istemci) ---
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
};
