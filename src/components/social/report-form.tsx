"use client";

import { useState, useTransition } from "react";
import { reportComment } from "@/lib/actions/public";

const REASONS = [
  { value: "spam", label: "Spam" },
  { value: "spoiler", label: "İşaretsiz spoiler" },
  { value: "abuse", label: "Hakaret / taciz" },
  { value: "other", label: "Diğer" },
] as const;
type Reason = (typeof REASONS)[number]["value"];

export function ReportForm({ commentId, onDone }: { commentId: number; onDone: () => void }) {
  const [reason, setReason] = useState<Reason>("spam");
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  if (msg?.ok) {
    return (
      <p role="status" className="text-sm text-emerald-700 dark:text-emerald-400">
        {msg.text}{" "}
        <button type="button" onClick={onDone} className="underline">
          Kapat
        </button>
      </p>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await reportComment({ id: commentId, reason, note });
          setMsg(res.ok ? { ok: true, text: "Şikâyetiniz alındı. Teşekkürler." } : { ok: false, text: res.error });
        });
      }}
      className="mt-2 flex flex-col gap-2 rounded-lg border border-neutral-200 p-3 text-sm dark:border-neutral-800"
    >
      <label className="flex flex-col gap-1">
        <span className="font-medium text-neutral-800 dark:text-neutral-200">Şikâyet nedeni</span>
        <select
          value={reason}
          onChange={(e) => setReason(e.target.value as Reason)}
          className="rounded-md border border-neutral-300 bg-white px-2 py-1 dark:border-neutral-700 dark:bg-neutral-900"
        >
          {REASONS.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1">
        <span className="font-medium text-neutral-800 dark:text-neutral-200">Not (isteğe bağlı)</span>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={500}
          rows={2}
          className="rounded-md border border-neutral-300 bg-white px-2 py-1 dark:border-neutral-700 dark:bg-neutral-900"
        />
      </label>
      {msg && !msg.ok && (
        <p role="alert" className="text-red-700 dark:text-red-400">
          {msg.text}
        </p>
      )}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-red-600 px-3 py-1.5 font-medium text-white hover:bg-red-500 disabled:opacity-50"
        >
          Şikâyet et
        </button>
        <button type="button" onClick={onDone} className="rounded-md px-3 py-1.5 hover:bg-neutral-100 dark:hover:bg-neutral-800">
          Vazgeç
        </button>
      </div>
    </form>
  );
}
