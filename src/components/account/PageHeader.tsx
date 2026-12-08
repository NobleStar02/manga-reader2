import type { ReactNode } from "react";

export default function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold text-stone-900 dark:text-stone-100">{title}</h1>
        {description && <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div aria-busy="true" aria-live="polite" className="space-y-4">
      <span className="sr-only">Yükleniyor…</span>
      <div className="h-8 w-48 animate-pulse rounded bg-stone-200 dark:bg-stone-800" />
      <div className="h-24 animate-pulse rounded-lg bg-stone-200 dark:bg-stone-800" />
      <div className="h-24 animate-pulse rounded-lg bg-stone-200 dark:bg-stone-800" />
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-stone-300 px-4 py-10 text-center text-sm text-stone-600 dark:border-stone-700 dark:text-stone-400">
      {children}
    </div>
  );
}
