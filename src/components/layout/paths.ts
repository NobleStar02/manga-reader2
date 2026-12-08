// Yol yardımcıları: başlık/altbilgi gizleme ve bakım modu istisnaları.

/** Okuyucu ve admin kendi düzenini kullanır; site başlığı/altbilgisi gösterilmez. */
export function hidesSiteChrome(pathname: string | null): boolean {
  if (!pathname) return false;
  return pathname.startsWith("/read/") || pathname === "/admin" || pathname.startsWith("/admin/");
}

/** Bakım modunda da açık kalan yollar (yöneticiler giriş yapabilsin diye). */
const AUTH_PATHS = ["/giris", "/kayit", "/sifremi-unuttum", "/sifre-sifirla", "/eposta-dogrula", "/api", "/dev/posta"];

export function isMaintenanceExempt(pathname: string | null): boolean {
  if (!pathname) return false;
  return AUTH_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"));
}

/** Açık yönlendirmeye karşı: yalnızca site içi yollar kabul edilir. */
export function safeNext(next: unknown, fallback = "/"): string {
  if (typeof next !== "string" || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}
