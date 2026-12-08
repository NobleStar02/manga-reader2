"use client";

import { useSyncExternalStore } from "react";
import { PROGRESS_KEY, type Progress } from "@/lib/catalog";

export type ProgressMap = Record<string, Progress>;

let cachedRaw: string | null | undefined;
let cachedValue: ProgressMap = {};

function parse(raw: string | null): ProgressMap {
  if (!raw) return {};
  try {
    const data: unknown = JSON.parse(raw);
    return data && typeof data === "object" ? (data as ProgressMap) : {};
  } catch {
    return {};
  }
}

function getSnapshot(): ProgressMap {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(PROGRESS_KEY);
  } catch {
    raw = null;
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedValue = parse(raw);
  }
  return cachedValue;
}

function subscribe(onChange: () => void) {
  const handler = (e: StorageEvent) => {
    if (e.key === null || e.key === PROGRESS_KEY) onChange();
  };
  window.addEventListener("storage", handler);
  window.addEventListener("focus", onChange);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener("focus", onChange);
  };
}

/** Sunucuda ve ilk hidrasyonda null döner; istemcide ilerleme haritası. */
export function useProgress(): ProgressMap | null {
  return useSyncExternalStore<ProgressMap | null>(subscribe, getSnapshot, () => null);
}
