import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { desc, eq, gt, gte, sql } from "drizzle-orm";
import { chapterNo } from "@/components/admin/content-options";
import { PageSkeleton } from "@/components/admin/page-skeleton";
import { Badge, Card, PageHeader, StatCard, focusRing, formatDateTime, formatNumber } from "@/components/admin/ui";
import { db, schema } from "@/db";
import { dispatchDueChapterNotifications } from "@/lib/notify";
import { can, requirePermission } from "@/lib/session";

export const metadata: Metadata = { title: "Genel bakış" };

const { user, series, chapter, comment, commentReport, auditLog } = schema;

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  const s = await requirePermission("admin.access", "/admin");
  const role = s.user.role;
  // Zamanı gelen bölümlerin bildirimleri (tekrar çağrılması güvenli).
  await dispatchDueChapterNotifications();

  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const [users, newUsers, seriesByPub, chapters, scheduled, visibleComments, openReports, topSeries, topChapters, recentAudit] = await Promise.all([
    db.$count(user),
    db.$count(user, gte(user.createdAt, weekAgo)),
    db.select({ published: series.published, n: sql<number>`count(*)` }).from(series).groupBy(series.published),
    db.$count(chapter),
    db.$count(chapter, gt(chapter.publishAt, now)),
    db.$count(comment, eq(comment.status, "visible")),
    db.$count(commentReport, eq(commentReport.status, "open")),
    db.select({ id: series.id, title: series.title, slug: series.slug, views: series.views, published: series.published }).from(series).orderBy(desc(series.views)).limit(5),
    db
      .select({ id: chapter.id, number: chapter.number, title: chapter.title, views: chapter.views, seriesId: series.id, seriesTitle: series.title })
      .from(chapter)
      .innerJoin(series, eq(chapter.seriesId, series.id))
      .orderBy(desc(chapter.views))
      .limit(5),
    db
      .select({ id: auditLog.id, action: auditLog.action, targetType: auditLog.targetType, targetId: auditLog.targetId, createdAt: auditLog.createdAt, actorName: user.name })
      .from(auditLog)
      .leftJoin(user, eq(auditLog.actorId, user.id))
      .orderBy(desc(auditLog.createdAt), desc(auditLog.id))
      .limit(10),
  ]);

  const published = Number(seriesByPub.find((r) => r.published)?.n ?? 0);
  const drafts = Number(seriesByPub.find((r) => !r.published)?.n ?? 0);
  const canContent = can(role, "content.manage");
  const canComments = can(role, "comments.moderate");
  const canUsers = can(role, "users.manage");
  const canAudit = can(role, "audit.view");

  return (
    <>
      <PageHeader title="Genel bakış" description={`Hoş geldiniz, ${s.user.name}.`} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Kullanıcı" value={formatNumber(users)} hint={`Son 7 günde +${formatNumber(newUsers)}`} href={canUsers ? "/admin/kullanicilar" : undefined} />
        <StatCard label="Yayındaki seri" value={formatNumber(published)} hint={`${formatNumber(drafts)} taslak`} href={canContent ? "/admin/seriler?yayin=1" : undefined} />
        <StatCard label="Bölüm" value={formatNumber(chapters)} hint={`${formatNumber(scheduled)} zamanlanmış`} />
        <StatCard label="Görünür yorum" value={formatNumber(visibleComments)} href={canComments ? "/admin/yorumlar" : undefined} />
        <StatCard label="Açık şikâyet" value={formatNumber(openReports)} href={canComments ? "/admin/yorumlar" : undefined} />
        <StatCard label="Yeni kullanıcı (7 gün)" value={formatNumber(newUsers)} />
        <StatCard label="Taslak seri" value={formatNumber(drafts)} href={canContent ? "/admin/seriler?yayin=0" : undefined} />
        <StatCard label="Zamanlanmış bölüm" value={formatNumber(scheduled)} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="En çok okunan seriler" padded={false}>
          {topSeries.length ? (
            <ol className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {topSeries.map((r, i) => (
                <li key={r.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                  <span className="w-5 text-right text-neutral-500 tabular-nums">{i + 1}.</span>
                  {canContent ? (
                    <Link href={`/admin/seriler/${r.id}`} className={`min-w-0 flex-1 truncate rounded font-medium hover:underline ${focusRing}`}>
                      {r.title}
                    </Link>
                  ) : (
                    <span className="min-w-0 flex-1 truncate font-medium">{r.title}</span>
                  )}
                  {!r.published ? <Badge>Taslak</Badge> : null}
                  <span className="text-neutral-600 tabular-nums dark:text-neutral-400">{formatNumber(r.views)} görüntülenme</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="p-4 text-sm text-neutral-600 dark:text-neutral-400">Henüz seri yok.</p>
          )}
        </Card>

        <Card title="En çok okunan bölümler" padded={false}>
          {topChapters.length ? (
            <ol className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {topChapters.map((r, i) => {
                const label = `${r.seriesTitle} · Bölüm ${chapterNo(r.number)}${r.title ? `: ${r.title}` : ""}`;
                return (
                  <li key={r.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                    <span className="w-5 text-right text-neutral-500 tabular-nums">{i + 1}.</span>
                    {canContent ? (
                      <Link href={`/admin/seriler/${r.seriesId}/bolumler/${r.id}`} className={`min-w-0 flex-1 truncate rounded font-medium hover:underline ${focusRing}`}>
                        {label}
                      </Link>
                    ) : (
                      <span className="min-w-0 flex-1 truncate font-medium">{label}</span>
                    )}
                    <span className="text-neutral-600 tabular-nums dark:text-neutral-400">{formatNumber(r.views)}</span>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="p-4 text-sm text-neutral-600 dark:text-neutral-400">Henüz bölüm yok.</p>
          )}
        </Card>
      </div>

      <Card
        className="mt-6"
        title="Son işlemler"
        padded={false}
        actions={
          canAudit ? (
            <Link href="/admin/denetim" className={`rounded text-sm font-medium text-amber-700 hover:underline dark:text-amber-400 ${focusRing}`}>
              Tüm denetim kaydı →
            </Link>
          ) : null
        }
      >
        {recentAudit.length ? (
          <ul className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {recentAudit.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 text-sm">
                <span className="font-medium text-neutral-900 dark:text-neutral-100">{a.actorName ?? "Sistem / silinmiş kullanıcı"}</span>
                <code className="rounded bg-neutral-100 px-1.5 py-0.5 text-xs text-neutral-800 dark:bg-neutral-800 dark:text-neutral-200">{a.action}</code>
                {a.targetType ? (
                  <span className="text-xs text-neutral-500 dark:text-neutral-400">
                    {a.targetType} #{a.targetId}
                  </span>
                ) : null}
                <time dateTime={a.createdAt.toISOString()} className="ml-auto text-xs text-neutral-500 dark:text-neutral-400">
                  {formatDateTime(a.createdAt)}
                </time>
              </li>
            ))}
          </ul>
        ) : (
          <p className="p-4 text-sm text-neutral-600 dark:text-neutral-400">Henüz kayıt yok.</p>
        )}
      </Card>
    </>
  );
}
