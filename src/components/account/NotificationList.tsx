"use client";

import Link from "next/link";
import { deleteNotification, deleteReadNotifications, markAllNotificationsRead, markNotificationsRead } from "@/lib/actions/account";
import ActionMessage from "./ActionMessage";
import { useAction } from "./useAction";
import { btnGhostDanger, btnSecondary, focusRing } from "./ui";

export interface NotificationItem {
  id: number;
  type: string;
  title: string;
  body: string;
  link: string;
  read: boolean;
  createdAt: string;
}

const TYPE_LABELS: Record<string, string> = {
  new_chapter: "Yeni bölüm",
  reply: "Yanıt",
  moderation: "Moderasyon",
  system: "Sistem",
};

/** Yalnızca site içi bağlantılar izlenir. */
function safeLink(link: string): string | null {
  return link.startsWith("/") && !link.startsWith("//") ? link : null;
}

export default function NotificationList({ items }: { items: NotificationItem[] }) {
  const { pending, result, run } = useAction();
  const unread = items.filter((n) => !n.read).length;
  const hasRead = items.length > unread;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-stone-600 dark:text-stone-400">
          {items.length} bildirim, {unread} okunmamış
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={pending || unread === 0} onClick={() => run(() => markAllNotificationsRead())} className={btnSecondary}>
            Tümünü okundu işaretle
          </button>
          <button
            type="button"
            disabled={pending || !hasRead}
            onClick={() => {
              if (confirm("Okunmuş tüm bildirimler silinsin mi?")) run(() => deleteReadNotifications());
            }}
            className={btnSecondary}
          >
            Okunmuşları sil
          </button>
        </div>
      </div>
      <ActionMessage result={result} />
      <ul className="divide-y divide-stone-200 rounded-lg border border-stone-200 bg-white dark:divide-stone-800 dark:border-stone-800 dark:bg-stone-900/60">
        {items.map((n) => {
          const href = safeLink(n.link);
          return (
            <li key={n.id} className={`flex gap-3 px-4 py-3 ${n.read ? "" : "bg-amber-50/70 dark:bg-amber-950/20"}`}>
              <span
                aria-hidden="true"
                className={`mt-2 h-2 w-2 shrink-0 rounded-full ${n.read ? "bg-transparent" : "bg-amber-500"}`}
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  {TYPE_LABELS[n.type] ?? "Bildirim"} · {n.createdAt}
                  {!n.read && <span className="sr-only"> · okunmamış</span>}
                </p>
                {href ? (
                  <Link
                    href={href}
                    onClick={() => {
                      if (!n.read) void markNotificationsRead([n.id]);
                    }}
                    className={`font-medium text-stone-900 hover:underline dark:text-stone-100 ${focusRing}`}
                  >
                    {n.title}
                  </Link>
                ) : (
                  <p className="font-medium text-stone-900 dark:text-stone-100">{n.title}</p>
                )}
                {n.body && <p className="mt-0.5 whitespace-pre-line text-sm text-stone-600 dark:text-stone-400">{n.body}</p>}
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1 sm:flex-row sm:items-start">
                {!n.read && (
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => run(() => markNotificationsRead([n.id]))}
                    className={`rounded-md px-2 py-1 text-sm text-stone-700 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800 ${focusRing}`}
                    aria-label={`"${n.title}" okundu olarak işaretle`}
                  >
                    Okundu
                  </button>
                )}
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => run(() => deleteNotification(n.id))}
                  className={btnGhostDanger}
                  aria-label={`"${n.title}" bildirimini sil`}
                >
                  Sil
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
