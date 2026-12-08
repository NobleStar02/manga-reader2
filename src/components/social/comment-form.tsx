"use client";

import { useId, useState, useTransition } from "react";

export const COMMENT_MAX = 2000;

/** Yorum yazma/düzenleme formu. onSubmit hata metni ya da null döndürür. */
export function CommentForm({
  initialBody = "",
  initialSpoiler = false,
  submitLabel,
  placeholder = "Yorumunuzu yazın…",
  autoFocus,
  onSubmit,
  onCancel,
}: {
  initialBody?: string;
  initialSpoiler?: boolean;
  submitLabel: string;
  placeholder?: string;
  autoFocus?: boolean;
  onSubmit: (body: string, spoiler: boolean) => Promise<string | null>;
  onCancel?: () => void;
}) {
  const [body, setBody] = useState(initialBody);
  const [spoiler, setSpoiler] = useState(initialSpoiler);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const id = useId();
  const trimmed = body.trim();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!trimmed || pending) return;
        start(async () => {
          setError(null);
          const err = await onSubmit(trimmed, spoiler);
          if (err) setError(err);
          else if (!initialBody) {
            setBody("");
            setSpoiler(false);
          }
        });
      }}
      className="flex flex-col gap-2"
    >
      <label htmlFor={id} className="sr-only">
        {submitLabel}
      </label>
      <textarea
        id={id}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        maxLength={COMMENT_MAX}
        rows={3}
        autoFocus={autoFocus}
        placeholder={placeholder}
        className="w-full resize-y rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:placeholder:text-neutral-400 dark:focus-visible:ring-neutral-100"
      />
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <label className="flex items-center gap-1.5 text-neutral-700 dark:text-neutral-300">
          <input type="checkbox" checked={spoiler} onChange={(e) => setSpoiler(e.target.checked)} />
          Spoiler içerir
        </label>
        <span className="text-xs tabular-nums text-neutral-500 dark:text-neutral-400">
          {body.length} / {COMMENT_MAX}
        </span>
        <div className="ml-auto flex gap-2">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="rounded-md px-3 py-1.5 text-neutral-700 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
            >
              Vazgeç
            </button>
          )}
          <button
            type="submit"
            disabled={!trimmed || pending}
            className="rounded-md bg-neutral-900 px-3 py-1.5 font-medium text-white hover:bg-neutral-700 disabled:opacity-50 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-300"
          >
            {pending ? "Gönderiliyor…" : submitLabel}
          </button>
        </div>
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {error}
        </p>
      )}
    </form>
  );
}
