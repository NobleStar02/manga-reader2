// Seri/bölüm formlarında kullanılan seçenekler ve yardımcılar (istemci + sunucu).

export const SERIES_STATUSES = ["ongoing", "completed", "hiatus", "cancelled"] as const;
export type SeriesStatus = (typeof SERIES_STATUSES)[number];
export const STATUS_LABELS: Record<SeriesStatus, string> = {
  ongoing: "Devam ediyor",
  completed: "Tamamlandı",
  hiatus: "Ara verildi",
  cancelled: "İptal edildi",
};

export const DIRECTIONS = ["rtl", "ltr", "vertical"] as const;
export type Direction = (typeof DIRECTIONS)[number];
export const DIRECTION_LABELS: Record<Direction, string> = {
  rtl: "Sağdan sola (manga)",
  ltr: "Soldan sağa",
  vertical: "Dikey (webtoon)",
};

export function statusLabel(s: string) {
  return STATUS_LABELS[s as SeriesStatus] ?? s;
}

// Türkiye 2016'dan beri kalıcı olarak UTC+3 (yaz saati yok).
const ISTANBUL_OFFSET_MS = 3 * 60 * 60 * 1000;

/** Date → datetime-local değeri ("YYYY-MM-DDTHH:mm", İstanbul saati). */
export function toIstanbulInput(d: Date) {
  return new Date(d.getTime() + ISTANBUL_OFFSET_MS).toISOString().slice(0, 16);
}

/** datetime-local değeri (İstanbul saati) → Date. Geçersizse null. */
export function fromIstanbulInput(v: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(v)) return null;
  const d = new Date(`${v.length === 16 ? `${v}:00` : v}+03:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Bölüm numarasını URL/görüntü için biçimlendirir: 1 → "1", 2.5 → "2.5". */
export function chapterNo(n: number) {
  return String(n);
}

/** Yayın zamanı gelecekteyse (zamanlanmış) true. */
export function isScheduled(publishAt: Date) {
  return publishAt.getTime() > Date.now();
}
