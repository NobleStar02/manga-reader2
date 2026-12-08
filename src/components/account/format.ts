// Tarih biçimleme (sunucuda çağrılır; istemciye hazır metin gönderilir).
const dateFmt = new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeZone: "Europe/Istanbul" });
const dateTimeFmt = new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Istanbul" });

export function formatDate(d: Date | null | undefined): string {
  return d ? dateFmt.format(d) : "";
}

export function formatDateTime(d: Date | null | undefined): string {
  return d ? dateTimeFmt.format(d) : "";
}

export function chapterLabel(n: number, title?: string | null): string {
  return `Bölüm ${n}${title ? `: ${title}` : ""}`;
}

export function readHref(slug: string, chapter: number, page?: number): string {
  return `/read/${slug}/${chapter}${page && page > 1 ? `?page=${page}` : ""}`;
}

export function seriesHref(slug: string): string {
  return `/series/${slug}`;
}

/** Basit kullanıcı aracısı özeti: "Firefox · Windows" gibi. */
export function describeUserAgent(ua: string | null | undefined): string {
  if (!ua) return "Bilinmeyen cihaz";
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /OPR\/|Opera/.test(ua)
      ? "Opera"
      : /Firefox\//.test(ua)
        ? "Firefox"
        : /Chrome\//.test(ua)
          ? "Chrome"
          : /Safari\//.test(ua)
            ? "Safari"
            : /curl|node|undici/i.test(ua)
              ? "Komut satırı"
              : "Tarayıcı";
  const os = /Windows/.test(ua)
    ? "Windows"
    : /Android/.test(ua)
      ? "Android"
      : /iPhone|iPad|iOS/.test(ua)
        ? "iOS"
        : /Mac OS X|Macintosh/.test(ua)
          ? "macOS"
          : /Linux/.test(ua)
            ? "Linux"
            : "";
  return os ? `${browser} · ${os}` : browser;
}
