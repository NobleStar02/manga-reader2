"use client";

import Link from "next/link";
import { useOptimistic } from "react";
import { removeFavorite, setFavoriteNotify } from "@/lib/actions/account";
import ActionMessage from "./ActionMessage";
import { useAction } from "./useAction";
import { btnGhostDanger, focusRing } from "./ui";

export interface FavoriteItem {
  seriesId: number;
  slug: string;
  title: string;
  coverUrl: string;
  notify: boolean;
  addedAt: string;
}

export default function FavoriteCard({ item }: { item: FavoriteItem }) {
  const { pending, result, run } = useAction();
  const [notify, setNotify] = useOptimistic(item.notify);

  return (
    <li className="flex flex-col overflow-hidden rounded-lg border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900/60">
      <Link href={`/series/${item.slug}`} className={`group block ${focusRing}`}>
        {item.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.coverUrl} alt="" className="aspect-[3/4] w-full object-cover transition group-hover:opacity-90" />
        ) : (
          <span className="block aspect-[3/4] w-full bg-stone-200 dark:bg-stone-800" />
        )}
        <span className="block truncate px-3 pt-2 text-sm font-medium text-stone-900 group-hover:underline dark:text-stone-100">{item.title}</span>
      </Link>
      <p className="px-3 text-xs text-stone-500 dark:text-stone-400">Eklendi: {item.addedAt}</p>
      <div className="mt-auto space-y-2 p-3">
        <label className="flex items-center gap-2 text-sm text-stone-700 dark:text-stone-300">
          <input
            type="checkbox"
            className="h-4 w-4 accent-amber-500"
            checked={notify}
            disabled={pending}
            onChange={(e) => {
              const v = e.target.checked;
              run(async () => {
                setNotify(v);
                return setFavoriteNotify(item.seriesId, v);
              });
            }}
          />
          Yeni bölüm bildirimi
        </label>
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            if (confirm(`"${item.title}" kütüphanenizden çıkarılsın mı?`)) run(() => removeFavorite(item.seriesId));
          }}
          className={btnGhostDanger}
        >
          Kütüphaneden çıkar
        </button>
        {result && !result.ok && <ActionMessage result={result} />}
      </div>
    </li>
  );
}
