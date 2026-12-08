"use client";

import { useState } from "react";
import { updateProfile } from "@/lib/actions/account";
import ActionMessage from "./ActionMessage";
import { useAction } from "./useAction";
import { btnPrimary, inputCls, labelCls } from "./ui";

export default function ProfileForm({ initial }: { initial: { name: string; bio: string; publicProfile: boolean } }) {
  const [name, setName] = useState(initial.name);
  const [bio, setBio] = useState(initial.bio);
  const [publicProfile, setPublicProfile] = useState(initial.publicProfile);
  const { pending, result, run } = useAction();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(() => updateProfile({ name, bio, publicProfile }));
      }}
      className="space-y-4"
    >
      <div>
        <label htmlFor="profile-name" className={labelCls}>
          Ad
        </label>
        <input id="profile-name" required minLength={2} maxLength={50} value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
      </div>
      <div>
        <label htmlFor="profile-bio" className={labelCls}>
          Biyografi
        </label>
        <textarea
          id="profile-bio"
          rows={4}
          maxLength={500}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          aria-describedby="profile-bio-count"
          className={inputCls}
        />
        <p id="profile-bio-count" className="mt-1 text-right text-xs text-stone-500 dark:text-stone-400">
          {bio.length}/500
        </p>
      </div>
      <label className="flex items-start gap-2 text-sm text-stone-700 dark:text-stone-300">
        <input type="checkbox" checked={publicProfile} onChange={(e) => setPublicProfile(e.target.checked)} className="mt-0.5 h-4 w-4 accent-amber-500" />
        <span>
          Herkese açık profil
          <span className="block text-xs text-stone-500 dark:text-stone-400">Açıkken diğer okurlar favorilerinizi ve son yorumlarınızı görebilir.</span>
        </span>
      </label>
      <ActionMessage result={result} />
      <button type="submit" disabled={pending} className={btnPrimary}>
        {pending ? "Kaydediliyor…" : "Kaydet"}
      </button>
    </form>
  );
}
