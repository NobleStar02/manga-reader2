/** Değişken adresli sayfalar için genel yükleme iskeleti (loading.tsx). */
export function RouteLoading() {
  return (
    <div className="mx-auto max-w-6xl animate-pulse space-y-4 px-4 py-6" aria-busy="true" aria-label="Yükleniyor">
      <div className="h-8 w-1/3 rounded bg-neutral-200 dark:bg-neutral-800" />
      <div className="h-4 w-1/2 rounded bg-neutral-200 dark:bg-neutral-800" />
      <div className="h-40 rounded bg-neutral-200 dark:bg-neutral-800" />
    </div>
  );
}
