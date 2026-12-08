"use client";

import Link from "next/link";
import { clearHistory, deleteHistoryItem } from "@/lib/actions/account";
import ActionMessage from "./ActionMessage";
import { useAction } from "./useAction";
import { btnGhostDanger, btnSecondary, focusRing } from "./ui";

export interface HistoryItem {
  chapterId: number;
  seriesTitle: string;
  seriesHref: string;
  chapterLabel: string;
  readHref: string;
  completed: boolean;
  readAt: string;
}

export default function HistoryList({ items }: { items: HistoryItem[] }) {
  const { pending, result, run } = useAction();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-stone-600 dark:text-stone-400">{items.length} kayıt</p>
        <button
          type="button"
          disabled={pending}
          className={btnSecondary}
          onClick={() => {
            if (confirm("Tüm okuma geçmişiniz silinsin mi? Bu işlem geri alınamaz.")) run(() => clearHistory());
          }}
        >
          Tümünü temizle
        </button>
      </div>
      <ActionMessage result={result} />
      <ul className="divide-y divide-stone-200 rounded-lg border border-stone-200 bg-white dark:divide-stone-800 dark:border-stone-800 dark:bg-stone-900/60">
        {items.map((h) => (
          <li key={h.chapterId} className="flex items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <Link href={h.readHref} className={`block truncate font-medium text-stone-900 hover:underline dark:text-stone-100 ${focusRing}`}>
                {h.chapterLabel}
              </Link>
              <p className="truncate text-sm text-stone-600 dark:text-stone-400">
                <Link href={h.seriesHref} className={`hover:underline ${focusRing}`}>
                  {h.seriesTitle}
                </Link>{" "}
                · {h.readAt}
                {h.completed && <span className="ml-2 rounded bg-emerald-100 px-1.5 py-0.5 text-xs text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">Bitti</span>}
              </p>
            </div>
            <button
              type="button"
              disabled={pending}
              onClick={() => run(() => deleteHistoryItem(h.chapterId))}
              className={btnGhostDanger}
              aria-label={`${h.seriesTitle}, ${h.chapterLabel} geçmişten sil`}
            >
              Sil
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
