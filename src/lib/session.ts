import "server-only";
import { headers } from "next/headers";
import { forbidden, redirect, unauthorized } from "next/navigation";
import { auth } from "@/lib/auth";

export type Role = "user" | "moderator" | "admin";

// Uygulama izinleri. Admin her şeyi yapar; moderatör içerik ve yorum moderasyonu yapar.
export const PERMISSIONS = {
  "admin.access": ["admin", "moderator"],
  "content.manage": ["admin", "moderator"], // seri, bölüm, sayfa, tür
  "content.delete": ["admin"],
  "comments.moderate": ["admin", "moderator"],
  "users.manage": ["admin"], // rol, yasaklama, oturum
  "settings.manage": ["admin"],
  "audit.view": ["admin"],
} as const satisfies Record<string, readonly Role[]>;
export type Permission = keyof typeof PERMISSIONS;

export function can(role: string | null | undefined, perm: Permission): boolean {
  return !!role && (PERMISSIONS[perm] as readonly string[]).includes(role);
}

export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}

/** Giriş zorunlu sayfalar/aksiyonlar. Sayfada: girişe yönlendirir. */
export async function requireUser(redirectTo?: string) {
  const s = await getSession();
  if (!s) {
    if (redirectTo !== undefined) redirect(`/giris?next=${encodeURIComponent(redirectTo)}`);
    unauthorized();
  }
  return s;
}

/** İzin zorunlu. Girişsiz → 401, yetkisiz → 403. */
export async function requirePermission(perm: Permission, redirectTo?: string) {
  const s = await requireUser(redirectTo);
  if (!can(s.user.role, perm)) forbidden();
  return s;
}

/** Server action'larda: hata fırlatmadan sonuç döndürmek için. */
export async function checkPermission(perm: Permission) {
  const s = await getSession();
  if (!s) return { ok: false as const, error: "Giriş yapmalısınız." };
  if (!can(s.user.role, perm)) return { ok: false as const, error: "Bu işlem için yetkiniz yok." };
  return { ok: true as const, session: s };
}
