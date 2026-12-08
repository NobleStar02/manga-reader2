import type { Metadata } from "next";
import { Suspense } from "react";
import AccountNav, { AccountNavFallback } from "@/components/account/AccountNav";
import { PageSkeleton } from "@/components/account/PageHeader";

export const metadata: Metadata = {
  title: { template: "%s · Hesabım · Manga Okuyucu", default: "Hesabım" },
  robots: { index: false },
};

// Sayfalar oturumu kendisi okur (requireUser); bu yüzden içerik <Suspense> içindedir.
export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-8 md:grid-cols-[13rem_1fr]">
      <aside className="md:sticky md:top-16 md:self-start">
        <p className="mb-2 hidden px-3 text-xs font-semibold uppercase tracking-wide text-stone-500 md:block dark:text-stone-400">Hesabım</p>
        <Suspense fallback={<AccountNavFallback />}>
          <AccountNav />
        </Suspense>
      </aside>
      <main className="min-w-0">
        <Suspense fallback={<PageSkeleton />}>{children}</Suspense>
      </main>
    </div>
  );
}
