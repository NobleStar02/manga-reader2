"use client";

import { useState } from "react";
import { updateNotificationPrefs } from "@/lib/actions/account";
import ActionMessage from "./ActionMessage";
import { useAction } from "./useAction";
import { btnPrimary } from "./ui";

export default function NotificationPrefsForm({ initial }: { initial: { notifyNewChapter: boolean; notifyReplies: boolean } }) {
  const [newChapter, setNewChapter] = useState(initial.notifyNewChapter);
  const [replies, setReplies] = useState(initial.notifyReplies);
  const { pending, result, run } = useAction();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(() => updateNotificationPrefs({ notifyNewChapter: newChapter, notifyReplies: replies }));
      }}
      className="space-y-4"
    >
      <fieldset className="space-y-3">
        <legend className="sr-only">Bildirim türleri</legend>
        <label className="flex items-start gap-2 text-sm text-stone-700 dark:text-stone-300">
          <input type="checkbox" checked={newChapter} onChange={(e) => setNewChapter(e.target.checked)} className="mt-0.5 h-4 w-4 accent-amber-500" />
          <span>
            Yeni bölümler
            <span className="block text-xs text-stone-500 dark:text-stone-400">
              Kütüphanenizdeki serilere yeni bölüm eklendiğinde. Seri bazında Kütüphanem sayfasından da kapatabilirsiniz.
            </span>
          </span>
        </label>
        <label className="flex items-start gap-2 text-sm text-stone-700 dark:text-stone-300">
          <input type="checkbox" checked={replies} onChange={(e) => setReplies(e.target.checked)} className="mt-0.5 h-4 w-4 accent-amber-500" />
          <span>
            Yorum yanıtları
            <span className="block text-xs text-stone-500 dark:text-stone-400">Birisi yorumunuza yanıt verdiğinde.</span>
          </span>
        </label>
      </fieldset>
      <ActionMessage result={result} />
      <button type="submit" disabled={pending} className={btnPrimary}>
        {pending ? "Kaydediliyor…" : "Kaydet"}
      </button>
    </form>
  );
}
