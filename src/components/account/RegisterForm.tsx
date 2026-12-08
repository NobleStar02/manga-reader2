"use client";

import Link from "next/link";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import Alert from "./Alert";
import { authErrorMessage } from "./auth-errors";
import ResendVerification from "./ResendVerification";
import { btnPrimary, inputCls, labelCls, linkCls, mutedCls } from "./ui";

export default function RegisterForm({ showDevMail }: { showDevMail: boolean }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    if (name.trim().length < 2) return setError("Ad en az 2 karakter olmalı.");
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError("Geçerli bir e-posta adresi girin.");
    if (password.length < 8) return setError("Şifre en az 8 karakter olmalı.");
    if (password !== confirm) return setError("Şifreler eşleşmiyor.");
    setPending(true);
    const { error } = await authClient.signUp.email({
      name: name.trim(),
      email: email.trim(),
      password,
      callbackURL: "/eposta-dogrula",
    });
    setPending(false);
    if (error) return setError(authErrorMessage(error, "Kayıt tamamlanamadı."));
    setDone(true);
  }

  if (done) {
    return (
      <div className="space-y-3">
        <Alert tone="success">
          <p className="font-medium">Doğrulama e-postası gönderildi.</p>
          <p className="mt-1">
            <strong>{email.trim()}</strong> adresine bir bağlantı gönderdik. Hesabınızı etkinleştirmek için bağlantıya tıklayın.
          </p>
        </Alert>
        <p className={mutedCls}>E-posta gelmedi mi? Spam klasörünü kontrol edin ya da yeniden gönderin.</p>
        <ResendVerification email={email.trim()} />
        {showDevMail && (
          <p className={mutedCls}>
            Geliştirme ortamı:{" "}
            <Link href="/dev/posta" className={linkCls}>
              posta kutusunu aç
            </Link>
          </p>
        )}
        <p className="text-sm">
          <Link href="/giris" className={linkCls}>
            Giriş sayfasına dön
          </Link>
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {error && <Alert tone="error">{error}</Alert>}
      <div>
        <label htmlFor="reg-name" className={labelCls}>
          Ad
        </label>
        <input id="reg-name" autoComplete="name" required maxLength={50} value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
      </div>
      <div>
        <label htmlFor="reg-email" className={labelCls}>
          E-posta
        </label>
        <input id="reg-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
      </div>
      <div>
        <label htmlFor="reg-password" className={labelCls}>
          Şifre
        </label>
        <input
          id="reg-password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          maxLength={128}
          aria-describedby="reg-password-hint"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={inputCls}
        />
        <p id="reg-password-hint" className="mt-1 text-xs text-stone-500 dark:text-stone-400">
          En az 8 karakter.
        </p>
      </div>
      <div>
        <label htmlFor="reg-confirm" className={labelCls}>
          Şifre (tekrar)
        </label>
        <input
          id="reg-confirm"
          type="password"
          autoComplete="new-password"
          required
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          className={inputCls}
        />
      </div>
      <button type="submit" disabled={pending} className={`${btnPrimary} w-full`}>
        {pending ? "Kaydediliyor…" : "Kayıt ol"}
      </button>
      <p className="text-center text-sm text-stone-600 dark:text-stone-400">
        Zaten hesabınız var mı?{" "}
        <Link href="/giris" className={linkCls}>
          Giriş yapın
        </Link>
      </p>
    </form>
  );
}
