import { STATUS_LABELS, type SeriesStatus } from "@/lib/catalog";

const STYLES: Record<SeriesStatus, string> = {
  ongoing: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200",
  completed: "bg-neutral-200 text-neutral-800 dark:bg-neutral-700 dark:text-neutral-100",
  hiatus: "bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200",
  cancelled: "bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-200",
};

export function StatusBadge({ status }: { status: SeriesStatus }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${STYLES[status] ?? STYLES.ongoing}`}>
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}
