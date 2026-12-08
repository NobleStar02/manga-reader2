import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { ADMIN_NAV } from "@/components/admin/nav";
import { AdminSidebar } from "@/components/admin/sidebar";
import { focusRing } from "@/components/admin/styles";
import { can, requirePermission } from "@/lib/session";

export const metadata: Metadata = {
  title: { template: "%s · Yönetim", default: "Yönetim" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}

async function AdminShell({ children }: { children: ReactNode }) {
  // Oturum başlıkları okunur → cacheComponents gereği Suspense içinde.
  const s = await requirePermission("admin.access", "/admin");
  const items = ADMIN_NAV.filter((n) => can(s.user.role, n.perm)).map(({ href, label }) => ({ href, label }));
  const roleLabel = s.user.role === "admin" ? "Yönetici" : s.user.role === "moderator" ? "Moderatör" : s.user.role;

  return (
    <div className="flex flex-1 flex-col bg-neutral-50 dark:bg-neutral-950">
      <div className="border-b border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2.5">
          <Link href="/admin" className={`rounded text-sm font-bold text-neutral-900 dark:text-neutral-100 ${focusRing}`}>
            <span className="text-amber-600 dark:text-amber-400">●</span> Yönetim paneli
          </Link>
          <div className="flex items-center gap-4 text-sm">
            <span className="text-neutral-700 dark:text-neutral-300">
              <span className="font-medium">{s.user.name}</span>{" "}
              <span className="text-xs text-neutral-500 dark:text-neutral-400">({roleLabel})</span>
            </span>
            <Link href="/" className={`rounded font-medium text-amber-700 hover:underline dark:text-amber-400 ${focusRing}`}>
              Siteye dön →
            </Link>
          </div>
        </div>
      </div>
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 md:flex-row">
        <AdminSidebar items={items} />
        <main id="admin-main" className="min-w-0 flex-1">
          {children}
        </main>
      </div>
    </div>
  );
}

function AdminSkeleton() {
  return (
    <div className="flex flex-1 flex-col bg-neutral-50 dark:bg-neutral-950" aria-busy="true">
      <div className="h-11 border-b border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900" />
      <div className="mx-auto flex w-full max-w-7xl flex-1 gap-6 px-4 py-6">
        <div className="hidden w-56 space-y-2 md:block">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="h-8 animate-pulse rounded-lg bg-neutral-200 dark:bg-neutral-800" />
          ))}
        </div>
        <div className="flex-1 space-y-4">
          <div className="h-8 w-48 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
          <div className="h-64 animate-pulse rounded-xl bg-neutral-200 dark:bg-neutral-800" />
        </div>
        <span className="sr-only">Yükleniyor…</span>
      </div>
    </div>
  );
}
