// Admin operasyon sayfalarının ortak gösterim yardımcıları (sunucu bileşenleri).
import Link from "next/link";
import { Badge, focusRing, formatDateTime } from "@/components/admin/ui";

export const ROLE_OPTIONS = [
  { value: "user", label: "Kullanıcı" },
  { value: "moderator", label: "Moderatör" },
  { value: "admin", label: "Yönetici" },
];

export function roleLabel(role: string) {
  return ROLE_OPTIONS.find((r) => r.value === role)?.label ?? role;
}

export function RoleBadge({ role }: { role: string }) {
  return <Badge tone={role === "admin" ? "amber" : role === "moderator" ? "blue" : "neutral"}>{roleLabel(role)}</Badge>;
}

export function isActivelyBanned(u: { banned: boolean | null; banExpires: Date | null }, now: number) {
  return !!u.banned && (!u.banExpires || u.banExpires.getTime() > now);
}

export function BanStatus({ banned, banExpires, now }: { banned: boolean | null; banExpires: Date | null; now: number }) {
  if (!isActivelyBanned({ banned, banExpires }, now)) return <Badge tone="green">Aktif</Badge>;
  return <Badge tone="red">{banExpires ? `Yasaklı · ${formatDateTime(banExpires)} tarihine dek` : "Yasaklı · süresiz"}</Badge>;
}

export function Avatar({ name, image, size = 32 }: { name: string; image: string | null; size?: number }) {
  const initial = (name.trim()[0] ?? "?").toLocaleUpperCase("tr-TR");
  if (image) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- kullanıcı görseli; boyutu bilinmiyor
      <img src={image} alt="" width={size} height={size} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-neutral-200 font-semibold text-neutral-700 dark:bg-neutral-700 dark:text-neutral-200"
      style={{ width: size, height: size, fontSize: size * 0.45 }}
    >
      {initial}
    </span>
  );
}

export const COMMENT_STATUS_OPTIONS = [
  { value: "visible", label: "Görünür" },
  { value: "hidden", label: "Gizlenmiş" },
  { value: "deleted", label: "Kullanıcı sildi" },
];

export function CommentStatusBadge({ status }: { status: string }) {
  const label = COMMENT_STATUS_OPTIONS.find((o) => o.value === status)?.label ?? status;
  return <Badge tone={status === "visible" ? "green" : status === "hidden" ? "amber" : "neutral"}>{label}</Badge>;
}

export const REPORT_REASONS: Record<string, string> = {
  spam: "Spam",
  spoiler: "Spoiler",
  abuse: "Hakaret / taciz",
  other: "Diğer",
};

export function reasonLabel(r: string) {
  return REPORT_REASONS[r] ?? r;
}

export function commentHref(c: { slug: string; chapterNumber: number | null }) {
  return c.chapterNumber === null ? `/series/${c.slug}` : `/read/${c.slug}/${c.chapterNumber}`;
}

/** Yorumun bulunduğu seri/bölüm bağlantısı. */
export function CommentTarget({ slug, seriesTitle, chapterNumber }: { slug: string; seriesTitle: string; chapterNumber: number | null }) {
  return (
    <Link href={commentHref({ slug, chapterNumber })} className={`rounded text-amber-700 hover:underline dark:text-amber-400 ${focusRing}`}>
      {seriesTitle}
      {chapterNumber !== null ? ` · Bölüm ${chapterNumber}` : ""}
    </Link>
  );
}

/** Yorum metni: düz metin (HTML çalıştırılmaz), spoiler işaretli. */
export function CommentBody({ body, spoiler, clamp = true }: { body: string; spoiler: boolean; clamp?: boolean }) {
  return (
    <div className="space-y-1">
      {spoiler ? <Badge tone="red">Spoiler</Badge> : null}
      <p className={`text-sm whitespace-pre-wrap break-words text-neutral-800 dark:text-neutral-200 ${clamp ? "line-clamp-4" : ""}`}>{body}</p>
    </div>
  );
}

export function totalPages(total: number, perPage: number) {
  return Math.max(1, Math.ceil(total / perPage));
}

/** Filtre formu etiketi (GET formları için; Field istemci bileşenine gerek yok). */
export function FilterLabel({ htmlFor, children }: { htmlFor: string; children: React.ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="mb-1 block text-xs font-medium text-neutral-700 dark:text-neutral-300">
      {children}
    </label>
  );
}
