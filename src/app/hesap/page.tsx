import { and, count, desc, eq, isNull, ne } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import Avatar from "@/components/account/Avatar";
import { chapterLabel, formatDateTime, readHref } from "@/components/account/format";
import PageHeader, { EmptyState } from "@/components/account/PageHeader";
import { cardCls, linkCls } from "@/components/account/ui";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Genel bakış" };

export default async function AccountOverviewPage() {
  const s = await requireUser("/hesap");
  const uid = s.user.id;
  const { favorite, readHistory, comment, notification, readingProgress, series, chapter } = schema;

  const [[fav], [read], [comments], [unread], progress] = await Promise.all([
    db
      .select({ n: count() })
      .from(favorite)
      .innerJoin(series, eq(series.id, favorite.seriesId))
      .where(and(eq(favorite.userId, uid), eq(series.published, true))),
    db.select({ n: count() }).from(readHistory).where(eq(readHistory.userId, uid)),
    db.select({ n: count() }).from(comment).where(and(eq(comment.userId, uid), ne(comment.status, "deleted"))),
    db.select({ n: count() }).from(notification).where(and(eq(notification.userId, uid), isNull(notification.readAt))),
    db
      .select({
        slug: series.slug,
        title: series.title,
        coverUrl: series.coverUrl,
        number: chapter.number,
        chapterTitle: chapter.title,
        page: readingProgress.page,
        updatedAt: readingProgress.updatedAt,
      })
      .from(readingProgress)
      .innerJoin(series, eq(series.id, readingProgress.seriesId))
      .innerJoin(chapter, eq(chapter.id, readingProgress.chapterId))
      .where(and(eq(readingProgress.userId, uid), eq(series.published, true)))
      .orderBy(desc(readingProgress.updatedAt))
      .limit(6),
  ]);

  const stats = [
    { label: "Favori", value: fav.n, href: "/hesap/kutuphane" },
    { label: "Okunan bölüm", value: read.n, href: "/hesap/gecmis" },
    { label: "Yorum", value: comments.n, href: "/hesap/yorumlar" },
    { label: "Okunmamış bildirim", value: unread.n, href: "/hesap/bildirimler" },
  ];

  return (
    <>
      <div className="mb-6 flex items-center gap-4">
        <Avatar name={s.user.name} image={s.user.image ?? null} size={56} />
        <PageHeader title={`Merhaba, ${s.user.name}`} description={s.user.email} />
      </div>

      <section aria-labelledby="stats-heading">
        <h2 id="stats-heading" className="sr-only">
          Özet
        </h2>
        <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {stats.map((st) => (
            <li key={st.label}>
              <Link
                href={st.href}
                className={`${cardCls} block hover:border-amber-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:hover:border-amber-600`}
              >
                <span className="block text-2xl font-bold text-stone-900 tabular-nums dark:text-stone-100">{st.value}</span>
                <span className="text-sm text-stone-600 dark:text-stone-400">{st.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="continue-heading" className="mt-8">
        <h2 id="continue-heading" className="mb-3 text-lg font-semibold text-stone-900 dark:text-stone-100">
          Okumaya devam et
        </h2>
        {progress.length === 0 ? (
          <EmptyState>
            Henüz okumaya başladığınız bir seri yok.{" "}
            <Link href="/" className={linkCls}>
              Serilere göz atın
            </Link>
            .
          </EmptyState>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {progress.map((p) => (
              <li key={p.slug}>
                <Link
                  href={readHref(p.slug, p.number, p.page)}
                  className={`${cardCls} flex gap-3 p-3 hover:border-amber-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:hover:border-amber-600`}
                >
                  {p.coverUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.coverUrl} alt="" className="h-20 w-14 shrink-0 rounded object-cover" />
                  ) : (
                    <span className="h-20 w-14 shrink-0 rounded bg-stone-200 dark:bg-stone-800" />
                  )}
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-stone-900 dark:text-stone-100">{p.title}</span>
                    <span className="block truncate text-sm text-stone-600 dark:text-stone-400">
                      {chapterLabel(p.number, p.chapterTitle)} · Sayfa {p.page}
                    </span>
                    <span className="mt-1 block text-xs text-stone-500">{formatDateTime(p.updatedAt)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
