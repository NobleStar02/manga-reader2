// Derleme sırasında üretilmemiş seriler (admin panelinden sonradan eklenenler) istek anında
// render edilir; bu sınır params/veritabanı erişimini Suspense içine alır.
export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl animate-pulse px-4 py-6" aria-busy="true" aria-label="Yükleniyor">
      <div className="h-4 w-24 rounded bg-neutral-200 dark:bg-neutral-800" />
      <div className="mt-6 grid gap-8 sm:grid-cols-[240px_1fr]">
        <div className="aspect-[2/3] rounded-lg bg-neutral-200 dark:bg-neutral-800" />
        <div className="space-y-3">
          <div className="h-8 w-2/3 rounded bg-neutral-200 dark:bg-neutral-800" />
          <div className="h-4 w-1/2 rounded bg-neutral-200 dark:bg-neutral-800" />
          <div className="h-20 rounded bg-neutral-200 dark:bg-neutral-800" />
        </div>
      </div>
    </div>
  );
}
