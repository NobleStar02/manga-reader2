import type { Permission } from "@/lib/session";

// Admin kenar menüsü. Her bağlantı yalnızca izni olan rollere gösterilir.
export const ADMIN_NAV: { href: string; label: string; perm: Permission }[] = [
  { href: "/admin", label: "Genel bakış", perm: "admin.access" },
  { href: "/admin/seriler", label: "Seriler", perm: "content.manage" },
  { href: "/admin/turler", label: "Türler", perm: "content.manage" },
  { href: "/admin/yorumlar", label: "Yorumlar ve şikâyetler", perm: "comments.moderate" },
  { href: "/admin/kullanicilar", label: "Kullanıcılar", perm: "users.manage" },
  { href: "/admin/denetim", label: "Denetim kaydı", perm: "audit.view" },
  { href: "/admin/ayarlar", label: "Site ayarları", perm: "settings.manage" },
];
