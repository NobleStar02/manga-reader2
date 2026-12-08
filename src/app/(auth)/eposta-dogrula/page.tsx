import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import Alert from "@/components/account/Alert";
import AuthCard, { FormSkeleton } from "@/components/account/AuthCard";
import { firstParam, type SearchParams } from "@/components/account/search-params";
import { btnPrimary, linkCls } from "@/components/account/ui";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "E-posta doğrulama" };

const ERRORS: Record<string, string> = {
  TOKEN_EXPIRED: "Doğrulama bağlantısının süresi dolmuş.",
  INVALID_TOKEN: "Doğrulama bağlantısı geçersiz.",
  USER_NOT_FOUND: "Bu bağlantıya ait hesap bulunamadı.",
  INVALID_USER: "Bu bağlantı başka bir hesaba ait. Çıkış yapıp tekrar deneyin.",
};

export default function VerifyEmailPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <AuthCard title="E-posta doğrulama">
      <Suspense fallback={<FormSkeleton rows={1} />}>
        <VerifyResult searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function VerifyResult({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const error = firstParam(sp.error);
  const isChange = firstParam(sp.tur) === "degisim";
  if (error) {
    return (
      <div className="space-y-3">
        <Alert tone="error">{ERRORS[error] ?? "Doğrulama tamamlanamadı."}</Alert>
        <p className="text-sm text-stone-600 dark:text-stone-400">
          {isChange ? (
            <>
              <Link href="/hesap/guvenlik" className={linkCls}>
                Güvenlik ayarlarından
              </Link>{" "}
              yeniden deneyin.
            </>
          ) : (
            <>
              Yeni bir bağlantı almak için{" "}
              <Link href="/giris" className={linkCls}>
                giriş yapmayı deneyin
              </Link>
              ; doğrulanmamış hesaplar için yeniden gönderme seçeneği sunulur.
            </>
          )}
        </p>
      </div>
    );
  }
  const s = await getSession();
  if (isChange) {
    return (
      <div className="space-y-3">
        <Alert tone="success">
          E-posta değişikliği onaylandı. Yeni adresinize bir doğrulama bağlantısı gönderildiyse işlemi tamamlamak için onu da açın.
        </Alert>
        <Link href={s ? "/hesap/guvenlik" : "/giris"} className={`text-sm ${linkCls}`}>
          {s ? "Güvenlik ayarlarına dön" : "Giriş yap"}
        </Link>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      <Alert tone="success">E-posta adresiniz doğrulandı. Hoş geldiniz!</Alert>
      {s ? (
        <Link href="/hesap" className={btnPrimary}>
          Hesabıma git
        </Link>
      ) : (
        <Link href="/giris" className={btnPrimary}>
          Giriş yap
        </Link>
      )}
    </div>
  );
}
