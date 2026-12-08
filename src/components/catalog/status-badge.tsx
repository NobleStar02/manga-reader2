import type { Series } from "@/lib/catalog";

export function StatusBadge({ status }: { status: Series["status"] }) {
  const ongoing = status === "ongoing";
  return (
    <span
      className={
        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium " +
        (ongoing
          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200"
          : "bg-neutral-200 text-neutral-800 dark:bg-neutral-700 dark:text-neutral-100")
      }
    >
      {ongoing ? "Devam ediyor" : "Tamamlandı"}
    </span>
  );
}
