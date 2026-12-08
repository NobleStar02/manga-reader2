// Better Auth istemci hatalarını Türkçe mesaja çevirir.
const MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "E-posta veya şifre hatalı.",
  INVALID_EMAIL: "Geçersiz e-posta adresi.",
  INVALID_PASSWORD: "Şifre hatalı.",
  EMAIL_NOT_VERIFIED: "E-posta adresiniz henüz doğrulanmamış.",
  PASSWORD_TOO_SHORT: "Şifre en az 8 karakter olmalı.",
  PASSWORD_TOO_LONG: "Şifre en fazla 128 karakter olabilir.",
  USER_ALREADY_EXISTS: "Bu e-posta adresiyle kayıtlı bir hesap var.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Bu e-posta adresiyle kayıtlı bir hesap var.",
  FAILED_TO_CREATE_USER: "Hesap oluşturulamadı. Kayıtlar kapalı olabilir.",
  INVALID_TOKEN: "Bağlantı geçersiz ya da süresi dolmuş.",
  TOKEN_EXPIRED: "Bağlantının süresi dolmuş.",
  EMAIL_ALREADY_VERIFIED: "E-posta adresiniz zaten doğrulanmış.",
};

export function authErrorMessage(error: { code?: string; message?: string; status?: number } | null | undefined, fallback = "Bir hata oluştu. Lütfen tekrar deneyin."): string {
  if (!error) return fallback;
  if (error.status === 429) return "Çok fazla deneme yaptınız. Lütfen biraz bekleyip tekrar deneyin.";
  if (error.code === "BANNED_USER") return error.message || "Hesabınız askıya alınmış.";
  if (error.code && MESSAGES[error.code]) return MESSAGES[error.code];
  return fallback;
}
