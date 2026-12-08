import { PROGRESS_KEY, type Progress } from "@/lib/catalog";

const CHANGE_EVENT = "manga-reader:progress-change";

export type ProgressMap = Record<string, Progress>;

export function subscribe(callback: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === PROGRESS_KEY) callback();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CHANGE_EVENT, callback);
  };
}

/** İstemci anlık görüntüsü: ham metin (kararlı karşılaştırma için). */
export function getSnapshot(): string {
  try {
    return localStorage.getItem(PROGRESS_KEY) ?? "";
  } catch {
    return "";
  }
}

/** Sunucuda / hidrasyon sırasında null: henüz monte edilmedi. */
export function getServerSnapshot(): null {
  return null;
}

export function parseProgress(raw: string): ProgressMap {
  if (!raw) return {};
  try {
    const data: unknown = JSON.parse(raw);
    return data && typeof data === "object" && !Array.isArray(data) ? (data as ProgressMap) : {};
  } catch {
    return {};
  }
}

function write(map: ProgressMap) {
  try {
    if (Object.keys(map).length === 0) localStorage.removeItem(PROGRESS_KEY);
    else localStorage.setItem(PROGRESS_KEY, JSON.stringify(map));
  } catch {
    // yoksay
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function removeProgress(slug: string) {
  const map = parseProgress(getSnapshot());
  delete map[slug];
  write(map);
}

export function clearProgress() {
  write({});
}
