"use client";

import Link from "next/link";
import { useState } from "react";
import { routes } from "@/lib/catalog";
import type { CommentView } from "@/lib/queries";
import { deleteComment, editComment } from "@/lib/actions/public";
import { Avatar } from "./avatar";
import { CommentForm } from "./comment-form";
import { RelativeTime } from "./relative-time";
import { ReportForm } from "./report-form";

const linkBtn =
  "rounded text-xs text-neutral-600 hover:text-neutral-900 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100 dark:focus-visible:ring-neutral-100";

export interface Viewer {
  id: string;
  name: string;
}

function CommentBody({ c, staff }: { c: CommentView; staff: boolean }) {
  const [revealed, setRevealed] = useState(false);

  if (c.status === "deleted") {
    return <p className="text-sm italic text-neutral-500 dark:text-neutral-400">Silindi</p>;
  }
  if (c.status === "hidden" && c.body == null) {
    return <p className="text-sm italic text-neutral-500 dark:text-neutral-400">Bu yorum moderatör tarafından gizlendi</p>;
  }
  const text = (
    <p className="whitespace-pre-wrap break-words text-sm text-neutral-800 dark:text-neutral-200">{c.body}</p>
  );
  return (
    <div>
      {c.status === "hidden" && staff && (
        <p className="mb-1 text-xs font-medium text-amber-700 dark:text-amber-400">
          Bu yorum moderatör tarafından gizlendi (yalnızca yetkililer görüyor)
        </p>
      )}
      {c.spoiler && !revealed ? (
        <div className="relative">
          <div aria-hidden="true" className="pointer-events-none select-none blur-sm">
            {text}
          </div>
          <button
            type="button"
            onClick={() => setRevealed(true)}
            className="absolute inset-0 flex items-center justify-center rounded-md bg-neutral-100/60 text-sm font-medium text-neutral-900 dark:bg-neutral-900/60 dark:text-neutral-100"
          >
            Spoiler içerir — göstermek için tıklayın
          </button>
        </div>
      ) : (
        <div className={c.status === "hidden" ? "opacity-60" : undefined}>
          {c.spoiler && <span className="mb-0.5 inline-block rounded bg-amber-100 px-1.5 text-xs text-amber-900 dark:bg-amber-900/50 dark:text-amber-200">Spoiler</span>}
          {text}
        </div>
      )}
    </div>
  );
}

export function CommentItem({
  comment: c,
  isReply,
  viewer,
  staff,
  canWrite,
  onReplyClick,
  onChange,
}: {
  comment: CommentView;
  isReply: boolean;
  viewer: Viewer | null;
  staff: boolean;
  canWrite: boolean;
  onReplyClick?: () => void;
  onChange: (c: CommentView) => void;
}) {
  const [mode, setMode] = useState<"view" | "edit" | "report">("view");
  const [error, setError] = useState<string | null>(null);
  const alive = c.status !== "deleted";

  const onDelete = async () => {
    if (!confirm("Yorum silinsin mi?")) return;
    setError(null);
    const res = await deleteComment(c.id);
    if (!res.ok) return setError(res.error);
    onChange({ ...c, status: "deleted", body: null });
  };

  return (
    <article id={`yorum-${c.id}`} className="flex gap-3 scroll-mt-20">
      {alive ? (
        <Link href={routes.profile(c.author.id)} className="shrink-0 rounded-full" tabIndex={-1} aria-hidden="true">
          <Avatar name={c.author.name} image={c.author.image} size={isReply ? 28 : 36} />
        </Link>
      ) : (
        <Avatar name="?" image={null} size={isReply ? 28 : 36} />
      )}
      <div className="min-w-0 flex-1">
        <header className="flex flex-wrap items-baseline gap-x-2 text-sm">
          {alive ? (
            <Link href={routes.profile(c.author.id)} className="font-semibold text-neutral-900 hover:underline dark:text-neutral-100">
              {c.author.name}
            </Link>
          ) : (
            <span className="font-semibold text-neutral-500">—</span>
          )}
          <RelativeTime at={c.createdAt} className="text-xs text-neutral-500 dark:text-neutral-400" />
          {c.editedAt && alive && <span className="text-xs text-neutral-500 dark:text-neutral-400">(düzenlendi)</span>}
        </header>

        <div className="mt-1">
          {mode === "edit" && c.body != null ? (
            <CommentForm
              initialBody={c.body}
              initialSpoiler={c.spoiler}
              submitLabel="Kaydet"
              autoFocus
              onCancel={() => setMode("view")}
              onSubmit={async (body, spoiler) => {
                const res = await editComment({ id: c.id, body, spoiler });
                if (!res.ok) return res.error;
                onChange({ ...res.comment, replies: c.replies });
                setMode("view");
                return null;
              }}
            />
          ) : (
            <CommentBody c={c} staff={staff} />
          )}
        </div>

        {alive && mode !== "edit" && (
          <div className="mt-1 flex flex-wrap gap-3">
            {!isReply && viewer && canWrite && onReplyClick && (
              <button type="button" onClick={onReplyClick} className={linkBtn}>
                Yanıtla
              </button>
            )}
            {c.own && c.status === "visible" && canWrite && (
              <button type="button" onClick={() => setMode("edit")} className={linkBtn}>
                Düzenle
              </button>
            )}
            {c.own && (
              <button type="button" onClick={onDelete} className={linkBtn}>
                Sil
              </button>
            )}
            {viewer && !c.own && (
              <button type="button" onClick={() => setMode(mode === "report" ? "view" : "report")} className={linkBtn}>
                Şikâyet et
              </button>
            )}
          </div>
        )}
        {mode === "report" && <ReportForm commentId={c.id} onDone={() => setMode("view")} />}
        {error && (
          <p role="alert" className="mt-1 text-sm text-red-700 dark:text-red-400">
            {error}
          </p>
        )}
      </div>
    </article>
  );
}
