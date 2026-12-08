import type { ReactNode } from "react";

/** Kimlik sayfaları için ortalanmış kart. */
export default function AuthCard({ title, description, children }: { title: string; description?: ReactNode; children: ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
      <div className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900/60">
        <h1 className="text-xl font-bold text-stone-900 dark:text-stone-100">{title}</h1>
        {description && <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">{description}</p>}
        <div className="mt-5">{children}</div>
      </div>
    </main>
  );
}

export function FormSkeleton({ rows = 2 }: { rows?: number }) {
  return (
    <div aria-hidden="true" className="space-y-4">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="space-y-1.5">
          <div className="h-4 w-20 animate-pulse rounded bg-stone-200 dark:bg-stone-800" />
          <div className="h-9 animate-pulse rounded-md bg-stone-200 dark:bg-stone-800" />
        </div>
      ))}
      <div className="h-9 animate-pulse rounded-md bg-amber-200 dark:bg-amber-900/40" />
    </div>
  );
}
