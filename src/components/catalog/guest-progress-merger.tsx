"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { PROGRESS_KEY } from "@/lib/catalog";
import { mergeGuestProgress } from "@/lib/actions/public";

/**
 * Girişli kullanıcı için: misafirken localStorage'a yazılmış ilerleme varsa hesaba aktarır (yenisi kazanır)
 * ve yerel kaydı temizler. Görünür çıktı üretmez.
 */
export function GuestProgressMerger({ refresh = false }: { refresh?: boolean }) {
  const router = useRouter();
  const done = useRef(false);

  useEffect(() => {
    if (done.current) return;
    done.current = true;
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(PROGRESS_KEY);
    } catch {
      return;
    }
    if (!raw) return;
    let entries: unknown[] = [];
    try {
      const data: unknown = JSON.parse(raw);
      if (data && typeof data === "object" && !Array.isArray(data)) entries = Object.values(data);
    } catch {
      /* bozuk kayıt: temizlenecek */
    }
    if (!entries.length) {
      try {
        localStorage.removeItem(PROGRESS_KEY);
      } catch {}
      return;
    }
    mergeGuestProgress(entries)
      .then((res) => {
        if (!res.ok) return;
        try {
          localStorage.removeItem(PROGRESS_KEY);
        } catch {}
        if (refresh && res.merged > 0) router.refresh();
      })
      .catch(() => {
        /* ağ hatası: bir sonraki yüklemede yeniden denenir */
      });
  }, [refresh, router]);

  return null;
}
