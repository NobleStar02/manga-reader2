import { and, desc, eq, isNull, lte, or } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Avatar from "@/components/account/Avatar";
import { chapterLabel, formatDate, formatDateTime, readHref, seriesHref } from "@/components/account/format";
import { EmptyState, PageSkeleton } from "@/components/account/PageHeader";
import { cardCls, focusRing, linkCls } from "@/components/account/ui";
import { getUserSettings } from "@/components/account/user-settings";
import { db, schema } from "@/db";
import { can, getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Profil", robots: { index: false } };

export default function PublicProfilePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8">
      <Suspense fallback={<PageSkeleton />}>
        <Profile params={params} />
      </Suspense>
    </main>
  );
}

async function Profile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!id || id.length > 100) notFound();
  const [u] = await db
    .select({ id: schema.user.id, name: schema.user.name, image: schema.user.image, createdAt: schema.user.createdAt, banned: schema.user.banned })
    .from(schema.user)
    .where(eq(schema.user.id, id));
  if (!u) notFound();

  const viewer = await getSession();
  const isOwner = viewer?.user.id === u.id;
  const isAdmin = can(viewer?.user.role, "users.manage");
  const prefs = await getUserSettings(u.id);
  if (u.banned && !isAdmin) notFound();
  if (!prefs.publicProfile && !isOwner && !isAdmin) notFound();

  const { favorite, series, comment, chapter } = schema;
  const now = new Date();
  const [favorites, comments] = await Promise.all([
    db
      .select({ id: series.id, slug: series.slug, title: series.title, coverUrl: series.coverUrl })
      .from(favorite)
      .innerJoin(series, eq(series.id, favorite.seriesId))
      .where(and(eq(favorite.userId, u.id), eq(series.published, true)))
      .orderBy(desc(favorite.createdAt))
      .limit(24),
    db
      .select({
        id: comment.id,
        body: comment.body,
        spoiler: comment.spoiler,
        createdAt: comment.createdAt,
        slug: series.slug,
        seriesTitle: series.title,
        chapterNumber: chapter.number,
      })
      .from(comment)
      .innerJoin(series, eq(series.id, comment.seriesId))
      .leftJoin(chapter, eq(chapter.id, comment.chapterId))
      .where(
        and(
          eq(comment.userId, u.id),
          eq(comment.status, "visible"),
          eq(series.published, true),
          or(isNull(comment.chapterId), lte(chapter.publishAt, now)),
        ),
      )
      .orderBy(desc(comment.createdAt))
      .limit(10),
  ]);

  return (
    <>
      {(!prefs.publicProfile || u.banned) && (
        <p role="status" className="mb-4 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-100">
          {u.banned ? "Bu kullanıcı yasaklı; profil yalnızca yöneticilere görünür." : "Profiliniz gizli; bu sayfayı yalnızca siz ve yöneticiler görebilir."}
        </p>
      )}
      <header className="flex items-center gap-4">
        <Avatar name={u.name} image={u.image} size={80} />
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-bold text-stone-900 dark:text-stone-100">{u.name}</h1>
          <p className="text-sm text-stone-600 dark:text-stone-400">Katılım: {formatDate(u.createdAt)}</p>
          {isOwner && (
            <Link href="/hesap/profil" className={`text-sm ${linkCls}`}>
              Profili düzenle
            </Link>
          )}
        </div>
      </header>
      {prefs.bio && <p className="mt-4 whitespace-pre-line break-words text-stone-800 dark:text-stone-200">{prefs.bio}</p>}

      <section aria-labelledby="fav-heading" className="mt-8">
        <h2 id="fav-heading" className="mb-3 text-lg font-semibold text-stone-900 dark:text-stone-100">
          Favoriler
        </h2>
        {favorites.length === 0 ? (
          <EmptyState>Henüz favori seri yok.</EmptyState>
        ) : (
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
            {favorites.map((f) => (
              <li key={f.id}>
                <Link href={seriesHref(f.slug)} className={`group block rounded ${focusRing}`}>
                  {f.coverUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={f.coverUrl} alt="" className="aspect-[3/4] w-full rounded object-cover group-hover:opacity-90" />
                  ) : (
                    <span className="block aspect-[3/4] w-full rounded bg-stone-200 dark:bg-stone-800" />
                  )}
                  <span className="mt-1 block truncate text-sm text-stone-800 group-hover:underline dark:text-stone-200">{f.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="comments-heading" className="mt-8">
        <h2 id="comments-heading" className="mb-3 text-lg font-semibold text-stone-900 dark:text-stone-100">
          Son yorumlar
        </h2>
        {comments.length === 0 ? (
          <EmptyState>Henüz yorum yok.</EmptyState>
        ) : (
          <ul className="space-y-3">
            {comments.map((c) => (
              <li key={c.id} className={`${cardCls} p-4`}>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  <Link
                    href={(c.chapterNumber !== null ? readHref(c.slug, c.chapterNumber) : seriesHref(c.slug)) + "#yorumlar"}
                    className={`font-medium text-stone-800 hover:underline dark:text-stone-200 ${focusRing}`}
                  >
                    {c.chapterNumber !== null ? `${c.seriesTitle} · ${chapterLabel(c.chapterNumber)}` : c.seriesTitle}
                  </Link>{" "}
                  · {formatDateTime(c.createdAt)}
                </p>
                {c.spoiler ? (
                  <details className="mt-2 text-sm">
                    <summary className={`cursor-pointer rounded text-amber-700 dark:text-amber-400 ${focusRing}`}>Spoiler içeriyor, göstermek için tıklayın</summary>
                    <p className="mt-1 whitespace-pre-line break-words text-stone-800 dark:text-stone-200">{c.body}</p>
                  </details>
                ) : (
                  <p className="mt-2 whitespace-pre-line break-words text-sm text-stone-800 dark:text-stone-200">{c.body}</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
