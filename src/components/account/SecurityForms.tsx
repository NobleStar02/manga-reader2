"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { changeEmail, changePassword, deleteAccount, revokeOtherSessions, revokeSession } from "@/lib/actions/account";
import ActionMessage from "./ActionMessage";
import { DELETE_CONFIRM_TEXT } from "./constants";
import { useAction } from "./useAction";
import { btnDanger, btnGhostDanger, btnPrimary, btnSecondary, inputCls, labelCls } from "./ui";

export function ChangePasswordForm() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [revokeOthers, setRevokeOthers] = useState(true);
  const { pending, result, run, setResult } = useAction();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (next !== confirm) return setResult({ ok: false, error: "Yeni şifreler eşleşmiyor." });
        run(() => changePassword({ currentPassword: current, newPassword: next, revokeOtherSessions: revokeOthers }), {
          onSuccess: () => {
            setCurrent("");
            setNext("");
            setConfirm("");
          },
        });
      }}
      className="space-y-4"
    >
      <div>
        <label htmlFor="pw-current" className={labelCls}>
          Mevcut şifre
        </label>
        <input id="pw-current" type="password" autoComplete="current-password" required value={current} onChange={(e) => setCurrent(e.target.value)} className={inputCls} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="pw-new" className={labelCls}>
            Yeni şifre
          </label>
          <input
            id="pw-new"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            maxLength={128}
            value={next}
            onChange={(e) => setNext(e.target.value)}
            className={inputCls}
          />
        </div>
        <div>
          <label htmlFor="pw-confirm" className={labelCls}>
            Yeni şifre (tekrar)
          </label>
          <input id="pw-confirm" type="password" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} className={inputCls} />
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm text-stone-700 dark:text-stone-300">
        <input type="checkbox" checked={revokeOthers} onChange={(e) => setRevokeOthers(e.target.checked)} className="h-4 w-4 accent-amber-500" />
        Diğer cihazlardaki oturumları kapat
      </label>
      <ActionMessage result={result} />
      <button type="submit" disabled={pending || !current || !next} className={btnPrimary}>
        {pending ? "Kaydediliyor…" : "Şifreyi değiştir"}
      </button>
    </form>
  );
}

export function ChangeEmailForm({ currentEmail, verified }: { currentEmail: string; verified: boolean }) {
  const [email, setEmail] = useState("");
  const { pending, result, run } = useAction();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(() => changeEmail({ newEmail: email }), { onSuccess: () => setEmail("") });
      }}
      className="space-y-4"
    >
      <p className="text-sm text-stone-700 dark:text-stone-300">
        Mevcut adres: <strong>{currentEmail}</strong>{" "}
        {verified ? (
          <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-xs text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">doğrulandı</span>
        ) : (
          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-900 dark:bg-amber-900/40 dark:text-amber-200">doğrulanmadı</span>
        )}
      </p>
      <div>
        <label htmlFor="email-new" className={labelCls}>
          Yeni e-posta adresi
        </label>
        <input id="email-new" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={`${inputCls} max-w-md`} />
      </div>
      <ActionMessage result={result} />
      <button type="submit" disabled={pending || !email} className={btnPrimary}>
        {pending ? "Gönderiliyor…" : "Onay bağlantısı gönder"}
      </button>
    </form>
  );
}

export interface SessionRow {
  id: string;
  device: string;
  ip: string;
  createdAt: string;
  updatedAt: string;
  current: boolean;
}

export function SessionList({ sessions }: { sessions: SessionRow[] }) {
  const { pending, result, run } = useAction();
  const others = sessions.filter((s) => !s.current).length;

  return (
    <div className="space-y-3">
      <ul className="divide-y divide-stone-200 rounded-lg border border-stone-200 dark:divide-stone-800 dark:border-stone-800">
        {sessions.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-stone-900 dark:text-stone-100">
                {s.device}
                {s.current && (
                  <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs font-normal text-amber-900 dark:bg-amber-900/40 dark:text-amber-200">Bu cihaz</span>
                )}
              </p>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                IP: {s.ip || "bilinmiyor"} · Giriş: {s.createdAt} · Son etkinlik: {s.updatedAt}
              </p>
            </div>
            {!s.current && (
              <button
                type="button"
                disabled={pending}
                onClick={() => run(() => revokeSession(s.id))}
                className={btnGhostDanger}
                aria-label={`${s.device} oturumunu kapat`}
              >
                Kapat
              </button>
            )}
          </li>
        ))}
      </ul>
      <ActionMessage result={result} />
      <button
        type="button"
        disabled={pending || others === 0}
        onClick={() => {
          if (confirm("Bu cihaz dışındaki tüm oturumlar kapatılsın mı?")) run(() => revokeOtherSessions());
        }}
        className={btnSecondary}
      >
        Diğer tüm oturumları kapat
      </button>
    </div>
  );
}

export function DeleteAccountForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [typed, setTyped] = useState("");
  const { pending, result, run } = useAction();
  const matches = typed.trim() === DELETE_CONFIRM_TEXT;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!matches) return;
        run(() => deleteAccount({ password, confirm: typed }), {
          onSuccess: () => {
            router.replace("/");
            router.refresh();
          },
        });
      }}
      className="space-y-4"
    >
      <p className="text-sm text-stone-700 dark:text-stone-300">
        Hesabınız, favorileriniz, okuma geçmişiniz, yorumlarınız ve bildirimleriniz kalıcı olarak silinir. Bu işlem geri alınamaz.
      </p>
      <div>
        <label htmlFor="del-password" className={labelCls}>
          Şifreniz
        </label>
        <input id="del-password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className={`${inputCls} max-w-md`} />
      </div>
      <div>
        <label htmlFor="del-confirm" className={labelCls}>
          Onaylamak için <strong className="font-mono">{DELETE_CONFIRM_TEXT}</strong> yazın
        </label>
        <input id="del-confirm" autoComplete="off" required value={typed} onChange={(e) => setTyped(e.target.value)} className={`${inputCls} max-w-md`} />
      </div>
      <ActionMessage result={result} />
      <button type="submit" disabled={pending || !password || !matches} className={btnDanger}>
        {pending ? "Siliniyor…" : "Hesabımı kalıcı olarak sil"}
      </button>
    </form>
  );
}
