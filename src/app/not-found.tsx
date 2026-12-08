import Link from "next/link";
import { routes } from "@/lib/catalog";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 text-center">
      <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">Sayfa bulunamadı</h1>
      <p className="mt-2 text-neutral-600 dark:text-neutral-400">Aradığınız sayfa mevcut değil ya da taşınmış olabilir.</p>
      <Link
        href={routes.home()}
        className="mt-6 inline-block rounded-lg bg-neutral-900 px-4 py-2 font-medium text-white hover:bg-neutral-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-300 dark:focus-visible:ring-neutral-100 dark:focus-visible:ring-offset-neutral-950"
      >
        Ana sayfaya dön
      </Link>
    </div>
  );
}
