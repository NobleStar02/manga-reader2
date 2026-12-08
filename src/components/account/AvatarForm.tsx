"use client";

import { useRef } from "react";
import { removeAvatar, uploadAvatar } from "@/lib/actions/account";
import ActionMessage from "./ActionMessage";
import Avatar from "./Avatar";
import { useAction } from "./useAction";
import { btnGhostDanger, btnSecondary } from "./ui";

export default function AvatarForm({ name, image, maxMb }: { name: string; image: string | null; maxMb: number }) {
  const { pending, result, run, setResult } = useAction();
  const inputRef = useRef<HTMLInputElement>(null);

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > maxMb * 1024 * 1024) {
      setResult({ ok: false, error: `Dosya çok büyük (en fazla ${maxMb} MB).` });
      return;
    }
    const fd = new FormData();
    fd.set("avatar", file);
    run(() => uploadAvatar(fd));
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-4">
        <Avatar name={name} image={image} size={80} />
        <div className="flex flex-wrap gap-2">
          <input
            ref={inputRef}
            id="avatar-file"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="sr-only"
            onChange={onFile}
            disabled={pending}
          />
          <button type="button" disabled={pending} onClick={() => inputRef.current?.click()} className={btnSecondary}>
            {pending ? "Yükleniyor…" : image ? "Avatarı değiştir" : "Avatar yükle"}
          </button>
          {image && (
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                if (confirm("Avatar kaldırılsın mı?")) run(() => removeAvatar());
              }}
              className={btnGhostDanger}
            >
              Kaldır
            </button>
          )}
        </div>
      </div>
      <p className="text-xs text-stone-500 dark:text-stone-400">JPEG, PNG, WebP veya GIF; en fazla {maxMb} MB.</p>
      <ActionMessage result={result} />
    </div>
  );
}
