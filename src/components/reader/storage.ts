"use client";

import { useSyncExternalStore } from "react";
import { PROGRESS_KEY, SETTINGS_KEY, type Progress, type ReadingDirection } from "@/lib/catalog";

const SETTINGS_EVENT = "manga-reader:settings-change";
const DIRECTIONS: ReadingDirection[] = ["rtl", "ltr", "vertical"];

function readDirection(): ReadingDirection | null {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return null;
    const d = (JSON.parse(raw) as { direction?: unknown }).direction;
    return DIRECTIONS.includes(d as ReadingDirection) ? (d as ReadingDirection) : null;
  } catch {
    return null;
  }
}

function subscribe(cb: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === SETTINGS_KEY) cb();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(SETTINGS_EVENT, cb);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(SETTINGS_EVENT, cb);
  };
}

/** Kullanıcının kaydettiği okuma yönü; yoksa seri varsayılanı. */
export function useReadingDirection(fallback: ReadingDirection): ReadingDirection {
  const saved = useSyncExternalStore(subscribe, readDirection, () => null);
  return saved ?? fallback;
}

export function saveDirection(direction: ReadingDirection) {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    const prev = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...prev, direction }));
  } catch {
    // depolama kullanılamıyor; yok say
  }
  window.dispatchEvent(new Event(SETTINGS_EVENT));
}

export function saveProgress(slug: string, chapter: number, page: number) {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    const all = (raw ? JSON.parse(raw) : {}) as Record<string, Progress>;
    all[slug] = { slug, chapter, page, updatedAt: Date.now() };
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(all));
  } catch {
    // depolama kullanılamıyor; yok say
  }
}
