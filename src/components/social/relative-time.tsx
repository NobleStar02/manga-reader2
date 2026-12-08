"use client";

import { useSyncExternalStore } from "react";
import { formatRelative } from "@/components/library/relative-time";

const noopSubscribe = () => () => {};

/** Göreli zaman ("3 saat önce"). Sunucuda/hidrasyonda tarih (UTC) gösterir, monte sonrası göreli metne geçer. */
export function RelativeTime({ at, className }: { at: number; className?: string }) {
  const text = useSyncExternalStore(
    noopSubscribe,
    () => formatRelative(at),
    () => null,
  );
  const iso = new Date(at).toISOString();
  return (
    <time dateTime={iso} title={text ? new Date(at).toLocaleString("tr") : undefined} className={className}>
      {text ?? iso.slice(0, 10)}
    </time>
  );
}
