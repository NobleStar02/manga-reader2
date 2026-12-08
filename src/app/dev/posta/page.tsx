import { desc } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Fragment, Suspense } from "react";
import { formatDateTime } from "@/components/account/format";
import PageHeader, { EmptyState, PageSkeleton } from "@/components/account/PageHeader";
import { cardCls, linkCls } from "@/components/account/ui";
import { db, schema } from "@/db";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Geliştirme posta kutusu", robots: { index: false } };

export default function DevMailPage() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8">
      <Suspense fallback={<PageSkeleton />}>
        <Mailbox />
      </Suspense>
    </main>
  );
}

const URL_RE = /(https?:\/\/[^\s]+)/g;

/** Düz metindeki bağlantıları tıklanabilir yapar (HTML yorumlanmaz). */
function Linkified({ text }: { text: string }) {
  const parts = text.split(URL_RE);
  return (
    <>
      {parts.map((p, i) =>
        i % 2 === 1 ? (
          <a key={i} href={p} className={`break-all ${linkCls}`}>
            {p}
          </a>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        ),
      )}
    </>
  );
}

async function Mailbox() {
  if (process.env.NODE_ENV === "production") {
    const s = await getSession();
    if (s?.user.role !== "admin") notFound();
  }
  const mails = await db.select().from(schema.devMail).orderBy(desc(schema.devMail.createdAt), desc(schema.devMail.id)).limit(100);

  return (
    <>
      <PageHeader title="Geliştirme posta kutusu" description="Gönderilen e-postalar burada görünür (en yeniden eskiye, son 100)." />
      {mails.length === 0 ? (
        <EmptyState>Henüz e-posta yok.</EmptyState>
      ) : (
        <ul className="space-y-3">
          {mails.map((m) => (
            <li key={m.id} className={cardCls}>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                {formatDateTime(m.createdAt)} · Alıcı: <span className="font-mono">{m.to}</span>
              </p>
              <h2 className="mt-1 font-semibold text-stone-900 dark:text-stone-100">{m.subject}</h2>
              <p className="mt-2 whitespace-pre-line break-words text-sm text-stone-800 dark:text-stone-200">
                <Linkified text={m.body} />
              </p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
