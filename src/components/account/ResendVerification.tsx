"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage } from "./auth-errors";
import { btnSecondary } from "./ui";

/** Doğrulama e-postasını yeniden gönderir. */
export default function ResendVerification({ email }: { email: string }) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  async function resend() {
    setState("sending");
    const { error } = await authClient.sendVerificationEmail({ email, callbackURL: "/eposta-dogrula" });
    if (error) {
      setError(authErrorMessage(error, "E-posta gönderilemedi."));
      setState("error");
    } else {
      setState("sent");
    }
  }

  return (
    <div className="mt-2 flex flex-wrap items-center gap-2">
      <button type="button" onClick={resend} disabled={state === "sending" || state === "sent"} className={btnSecondary}>
        {state === "sending" ? "Gönderiliyor…" : state === "sent" ? "Gönderildi" : "Doğrulama e-postasını yeniden gönder"}
      </button>
      <span role="status" className="text-sm">
        {state === "sent" && "Yeni bir doğrulama bağlantısı gönderdik."}
        {state === "error" && error}
      </span>
    </div>
  );
}
