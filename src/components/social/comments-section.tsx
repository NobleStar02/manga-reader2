import { can } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { getCommentsPage, getViewerSession } from "@/lib/queries";
import { routes } from "@/lib/catalog";
import { CommentThread } from "./comment-thread";

/**
 * Yorumlar (sunucu bileşeni; oturuma bağlı olduğu için <Suspense> içinde render edilmelidir).
 * chapterId null → seri yorumları; değilse bölüm yorumları.
 */
export async function CommentsSection({
  seriesId,
  chapterId,
  returnTo,
  className,
}: {
  seriesId: number;
  chapterId: number | null;
  returnTo: string;
  className?: string;
}) {
  const [session, settings] = await Promise.all([getViewerSession(), getSettings()]);
  const staff = can(session?.user.role, "comments.moderate");
  const page = await getCommentsPage({ seriesId, chapterId, viewerId: session?.user.id ?? null, staff });
  const viewer = session && !session.user.banned ? { id: session.user.id, name: session.user.name } : null;

  return (
    <section id="yorumlar" aria-labelledby="comments-heading" className={className}>
      <h2 id="comments-heading" className="mb-4 text-xl font-semibold text-neutral-900 dark:text-neutral-100">
        Yorumlar
      </h2>
      <CommentThread
        seriesId={seriesId}
        chapterId={chapterId}
        initial={page}
        viewer={viewer}
        staff={staff}
        enabled={settings.commentsEnabled}
        loginHref={routes.login(`${returnTo}#yorumlar`)}
      />
    </section>
  );
}

export function CommentsFallback() {
  return (
    <p role="status" className="mt-10 text-sm text-neutral-500 dark:text-neutral-400">
      Yorumlar yükleniyor…
    </p>
  );
}
