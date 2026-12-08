"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import type { CommentPage, CommentView } from "@/lib/queries";
import { createComment, loadComments } from "@/lib/actions/public";
import { CommentForm } from "./comment-form";
import { CommentItem, type Viewer } from "./comment-item";

export function CommentThread({
  seriesId,
  chapterId,
  initial,
  viewer,
  staff,
  enabled,
  loginHref,
}: {
  seriesId: number;
  chapterId: number | null;
  initial: CommentPage;
  viewer: Viewer | null;
  staff: boolean;
  enabled: boolean;
  loginHref: string;
}) {
  const [items, setItems] = useState<CommentView[]>(initial.items);
  const [cursor, setCursor] = useState<number | null>(initial.nextCursor);
  const [replyTo, setReplyTo] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, start] = useTransition();
  const canWrite = !!viewer && enabled;

  const replace = (c: CommentView) =>
    setItems((list) =>
      list.map((t) =>
        t.id === c.id ? { ...c, replies: t.replies } : { ...t, replies: t.replies.map((r) => (r.id === c.id ? c : r)) },
      ),
    );

  const create = async (body: string, spoiler: boolean, parentId: number | null) => {
    const res = await createComment({ seriesId, chapterId, parentId, body, spoiler });
    if (!res.ok) return res.error;
    const c = res.comment;
    if (c.parentId == null) setItems((list) => [c, ...list]);
    else setItems((list) => list.map((t) => (t.id === c.parentId ? { ...t, replies: [...t.replies, c] } : t)));
    setReplyTo(null);
    return null;
  };

  const more = () =>
    start(async () => {
      if (cursor == null) return;
      setError(null);
      const res = await loadComments({ seriesId, chapterId, before: cursor });
      if (!res.ok) return setError(res.error);
      setItems((list) => {
        const seen = new Set(list.map((x) => x.id));
        return [...list, ...res.page.items.filter((x) => !seen.has(x.id))];
      });
      setCursor(res.page.nextCursor);
    });

  return (
    <div className="flex flex-col gap-6">
      {!enabled ? (
        <p className="rounded-lg border border-neutral-200 p-3 text-sm text-neutral-600 dark:border-neutral-800 dark:text-neutral-400">
          Yorumlar kapalı.
        </p>
      ) : viewer ? (
        <CommentForm submitLabel="Yorum gönder" onSubmit={(b, s) => create(b, s, null)} />
      ) : (
        <p className="rounded-lg border border-neutral-200 p-3 text-sm text-neutral-600 dark:border-neutral-800 dark:text-neutral-400">
          <Link href={loginHref} className="font-medium text-neutral-900 underline dark:text-neutral-100">
            Yorum yazmak için giriş yapın
          </Link>
        </p>
      )}

      {items.length === 0 ? (
        <p className="text-sm text-neutral-600 dark:text-neutral-400">Henüz yorum yok.</p>
      ) : (
        <ul className="flex flex-col gap-5">
          {items.map((t) => (
            <li key={t.id} className="flex flex-col gap-3">
              <CommentItem
                comment={t}
                isReply={false}
                viewer={viewer}
                staff={staff}
                canWrite={canWrite}
                onReplyClick={() => setReplyTo(replyTo === t.id ? null : t.id)}
                onChange={replace}
              />
              {(t.replies.length > 0 || replyTo === t.id) && (
                <ul className="ml-12 flex flex-col gap-3 border-l border-neutral-200 pl-4 dark:border-neutral-800">
                  {t.replies.map((r) => (
                    <li key={r.id}>
                      <CommentItem comment={r} isReply viewer={viewer} staff={staff} canWrite={canWrite} onChange={replace} />
                    </li>
                  ))}
                  {replyTo === t.id && canWrite && (
                    <li>
                      <CommentForm
                        submitLabel="Yanıt gönder"
                        placeholder={`${t.author.name} kullanıcısına yanıt…`}
                        autoFocus
                        onCancel={() => setReplyTo(null)}
                        onSubmit={(b, s) => create(b, s, t.id)}
                      />
                    </li>
                  )}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}

      {error && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {error}
        </p>
      )}
      {cursor != null && (
        <button
          type="button"
          onClick={more}
          disabled={loading}
          className="self-center rounded-lg border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-900 hover:bg-neutral-100 disabled:opacity-60 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
        >
          {loading ? "Yükleniyor…" : "Daha fazla"}
        </button>
      )}
    </div>
  );
}
