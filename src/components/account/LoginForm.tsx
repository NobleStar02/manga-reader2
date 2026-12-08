"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import Alert from "./Alert";
import { authErrorMessage } from "./auth-errors";
import ResendVerification from "./ResendVerification";
import { btnPrimary, inputCls, labelCls, linkCls } from "./ui";

export default function LoginForm({ next }: { next: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<{ text: string; unverified?: boolean } | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const { error } = await authClient.signIn.email({ email: email.trim(), password, rememberMe: remember });
    if (error) {
      setPending(false);
      setError({ text: authErrorMessage(error, "Giriş yapılamadı."), unverified: error.code === "EMAIL_NOT_VERIFIED" });
      return;
    }
    router.replace(next);
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {error && (
        <Alert tone="error">
          <p>{error.text}</p>
          {error.unverified && (
            <>
              <p className="mt-1">Gelen kutunuzdaki bağlantıya tıklayarak adresinizi doğrulayın.</p>
              <ResendVerification email={email.trim()} />
            </>
          )}
        </Alert>
      )}
      <div>
        <label htmlFor="login-email" className={labelCls}>
          E-posta
        </label>
        <input
          id="login-email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={inputCls}
        />
      </div>
      <div>
        <div className="flex items-baseline justify-between">
          <label htmlFor="login-password" className={labelCls}>
            Şifre
          </label>
          <Link href="/sifremi-unuttum" className={`text-xs ${linkCls}`}>
            Şifremi unuttum
          </Link>
        </div>
        <input
          id="login-password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={inputCls}
        />
      </div>
      <label className="flex items-center gap-2 text-sm text-stone-700 dark:text-stone-300">
        <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="h-4 w-4 accent-amber-500" />
        Beni hatırla
      </label>
      <button type="submit" disabled={pending || !email || !password} className={`${btnPrimary} w-full`}>
        {pending ? "Giriş yapılıyor…" : "Giriş yap"}
      </button>
      <p className="text-center text-sm text-stone-600 dark:text-stone-400">
        Hesabınız yok mu?{" "}
        <Link href="/kayit" className={linkCls}>
          Kayıt olun
        </Link>
      </p>
    </form>
  );
}
