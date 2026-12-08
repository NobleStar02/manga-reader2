/** Admin sayfaları için Suspense yedeği. */
export function PageSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true">
      <div className="h-8 w-56 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
      <div className="h-72 animate-pulse rounded-xl bg-neutral-200 dark:bg-neutral-800" />
      <span className="sr-only">Yükleniyor…</span>
    </div>
  );
}
