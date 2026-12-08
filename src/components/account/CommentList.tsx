"use client";

import Link from "next/link";
import { deleteOwnComment } from "@/lib/actions/account";
import ActionMessage from "./ActionMessage";
import { useAction } from "./useAction";
import { btnGhostDanger, focusRing } from "./ui";

export interface OwnComment {
  id: number;
  body: string;
  spoiler: boolean;
  hidden: boolean;
  isReply: boolean;
  targetLabel: string;
  targetHref: string;
  createdAt: string;
  edited: boolean;
}

export default function CommentList({ items }: { items: OwnComment[] }) {
  const { pending, result, run } = useAction();
  return (
    <div className="space-y-4">
      <ActionMessage result={result} />
      <ul className="space-y-3">
        {items.map((c) => (
          <li key={c.id} className="rounded-lg border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900/60">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-stone-500 dark:text-stone-400">
              <Link href={c.targetHref} className={`font-medium text-stone-800 hover:underline dark:text-stone-200 ${focusRing}`}>
                {c.targetLabel}
              </Link>
              <span>· {c.createdAt}</span>
              {c.edited && <span>· düzenlendi</span>}
              {c.isReply && <span className="rounded bg-stone-100 px-1.5 py-0.5 dark:bg-stone-800">Yanıt</span>}
              {c.spoiler && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200">Spoiler</span>}
              {c.hidden && (
                <span className="rounded bg-red-100 px-1.5 py-0.5 text-red-800 dark:bg-red-950 dark:text-red-300">Moderatör tarafından gizlendi</span>
              )}
            </div>
            {/* Düz metin: HTML yorumlanmaz. */}
            <p className="mt-2 whitespace-pre-line break-words text-sm text-stone-800 dark:text-stone-200">{c.body}</p>
            <div className="mt-2 flex justify-end">
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  if (confirm("Bu yorum silinsin mi?")) run(() => deleteOwnComment(c.id));
                }}
                className={btnGhostDanger}
              >
                Sil
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
