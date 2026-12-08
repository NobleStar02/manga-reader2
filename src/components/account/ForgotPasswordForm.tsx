"use client";

import Link from "next/link";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import Alert from "./Alert";
import { authErrorMessage } from "./auth-errors";
import { btnPrimary, inputCls, labelCls, linkCls } from "./ui";

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError("Geçerli bir e-posta adresi girin.");
    setPending(true);
    const { error } = await authClient.requestPasswordReset({ email: email.trim(), redirectTo: "/sifre-sifirla" });
    setPending(false);
    if (error) return setError(authErrorMessage(error, "İstek gönderilemedi."));
    setSent(true);
  }

  if (sent) {
    return (
      <div className="space-y-3">
        <Alert tone="success">
          Bu adresle kayıtlı bir hesap varsa şifre sıfırlama bağlantısı gönderdik. Bağlantı 1 saat geçerlidir.
        </Alert>
        <Link href="/giris" className={`text-sm ${linkCls}`}>
          Giriş sayfasına dön
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {error && <Alert tone="error">{error}</Alert>}
      <div>
        <label htmlFor="forgot-email" className={labelCls}>
          E-posta
        </label>
        <input id="forgot-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
      </div>
      <button type="submit" disabled={pending} className={`${btnPrimary} w-full`}>
        {pending ? "Gönderiliyor…" : "Sıfırlama bağlantısı gönder"}
      </button>
      <p className="text-center text-sm">
        <Link href="/giris" className={linkCls}>
          Giriş sayfasına dön
        </Link>
      </p>
    </form>
  );
}
