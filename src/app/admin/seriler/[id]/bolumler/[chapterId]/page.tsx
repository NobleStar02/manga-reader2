import type { Metadata } from "next";
import { Suspense } from "react";
import { and, asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { ChapterForm, PageUploadFields } from "@/components/admin/chapter-form";
import { chapterNo, isScheduled, toIstanbulInput } from "@/components/admin/content-options";
import { PageSkeleton } from "@/components/admin/page-skeleton";
import {
  ActionButton,
  ActionForm,
  Alert,
  Badge,
  Card,
  ConfirmButton,
  EmptyState,
  LinkButton,
  PageHeader,
  SubmitButton,
  formatDateTime,
  formatNumber,
} from "@/components/admin/ui";
import { db, schema } from "@/db";
import { appendPages, deleteChapter, deletePage, movePage, replacePage, updateChapter } from "@/lib/actions/admin-content";
import { can, requirePermission } from "@/lib/session";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Bölümü düzenle" };

type Props = { params: Promise<{ id: string; chapterId: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export default function EditChapterPage(props: Props) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EditChapter {...props} />
    </Suspense>
  );
}

async function EditChapter({ params, searchParams }: Props) {
  const { id: rawSeries, chapterId: rawChapter } = await params;
  const session = await requirePermission("content.manage", `/admin/seriler/${rawSeries}/bolumler/${rawChapter}`);
  const seriesId = Number(rawSeries);
  const chapterId = Number(rawChapter);
  if (!Number.isInteger(seriesId) || !Number.isInteger(chapterId) || seriesId <= 0 || chapterId <= 0) notFound();
  const sp = await searchParams;

  const [row] = await db
    .select({ chapter: schema.chapter, seriesTitle: schema.series.title, slug: schema.series.slug })
    .from(schema.chapter)
    .innerJoin(schema.series, eq(schema.chapter.seriesId, schema.series.id))
    .where(and(eq(schema.chapter.id, chapterId), eq(schema.chapter.seriesId, seriesId)));
  if (!row) notFound();
  const c = row.chapter;
  const [pages, settings] = await Promise.all([
    db.select().from(schema.page).where(eq(schema.page.chapterId, chapterId)).orderBy(asc(schema.page.position), asc(schema.page.id)),
    getSettings(),
  ]);
  const scheduled = isScheduled(c.publishAt);
  const canDelete = can(session.user.role, "content.delete");

  return (
    <>
      <PageHeader
        title={`Bölüm ${chapterNo(c.number)}${c.title ? `: ${c.title}` : ""}`}
        description={
          <span className="inline-flex flex-wrap items-center gap-2">
            <span>{row.seriesTitle}</span>
            {scheduled ? <Badge tone="amber">Zamanlanmış: {formatDateTime(c.publishAt)}</Badge> : <Badge tone="green">Yayında</Badge>}
            <span>
              {formatNumber(pages.length)} sayfa · {formatNumber(c.views)} görüntülenme
            </span>
          </span>
        }
        back={{ href: `/admin/seriler/${seriesId}/bolumler`, label: "Bölümler" }}
        actions={
          <LinkButton href={`/read/${row.slug}/${chapterNo(c.number)}`} external>
            Sitede görüntüle ↗
          </LinkButton>
        }
      />
      {sp.kaydedildi ? <Alert tone="success">Bölüm oluşturuldu.</Alert> : null}

      <Card title="Bölüm bilgileri">
        <ChapterForm
          action={updateChapter}
          maxUploadMb={settings.maxUploadMb}
          values={{ id: c.id, seriesId, number: chapterNo(c.number), title: c.title, publishAt: toIstanbulInput(c.publishAt) }}
        />
      </Card>

      <Card title={`Sayfalar (${pages.length})`} className="mt-6">
        {pages.length === 0 ? (
          <EmptyState title="Bu bölümde sayfa yok." description="Aşağıdan görsel veya CBZ/ZIP yükleyin." />
        ) : (
          <ol className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {pages.map((p, i) => (
              <li key={p.id} className="flex flex-col rounded-lg border border-neutral-200 p-2 dark:border-neutral-800">
                <a href={p.url} target="_blank" rel="noopener" className="block rounded focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:outline-none">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={p.url}
                    alt={`Sayfa ${p.position}`}
                    loading="lazy"
                    width={p.width ?? undefined}
                    height={p.height ?? undefined}
                    className="aspect-[2/3] w-full rounded bg-neutral-100 object-contain dark:bg-neutral-800"
                  />
                </a>
                <div className="mt-2 flex items-center justify-between gap-1">
                  <span className="text-sm font-semibold tabular-nums">#{p.position}</span>
                  <span className="text-xs text-neutral-500">{p.width && p.height ? `${p.width}×${p.height}` : ""}</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1">
                  <ActionButton action={movePage} fields={{ pageId: p.id, dir: "up" }} label={`Sayfa ${p.position}: yukarı taşı`} disabled={i === 0}>
                    ↑
                  </ActionButton>
                  <ActionButton action={movePage} fields={{ pageId: p.id, dir: "down" }} label={`Sayfa ${p.position}: aşağı taşı`} disabled={i === pages.length - 1}>
                    ↓
                  </ActionButton>
                  <ConfirmButton action={deletePage} fields={{ pageId: p.id }} prompt="Silinsin mi?" confirmLabel="Sil" label={`Sayfa ${p.position}: sil`}>
                    Sil
                  </ConfirmButton>
                </div>
                <details className="mt-2 text-xs">
                  <summary className="cursor-pointer text-neutral-600 hover:underline dark:text-neutral-400">Değiştir</summary>
                  <ActionForm action={replacePage} className="mt-2 space-y-2" encType="multipart/form-data" resetOnSuccess>
                    <input type="hidden" name="pageId" value={p.id} />
                    <label className="sr-only" htmlFor={`replace-${p.id}`}>
                      Sayfa {p.position} için yeni görsel
                    </label>
                    <input id={`replace-${p.id}`} type="file" name="file" required accept="image/jpeg,image/png,image/webp,image/gif" className="block w-full text-xs" />
                    <SubmitButton size="sm" variant="secondary" pendingLabel="Yükleniyor…">
                      Yükle
                    </SubmitButton>
                  </ActionForm>
                </details>
              </li>
            ))}
          </ol>
        )}
      </Card>

      <Card title="Sayfa ekle" className="mt-6">
        <ActionForm action={appendPages} className="space-y-4" encType="multipart/form-data" resetOnSuccess>
          <input type="hidden" name="chapterId" value={c.id} />
          <PageUploadFields maxUploadMb={settings.maxUploadMb} />
          <p className="text-xs text-neutral-500 dark:text-neutral-400">Yeni sayfalar mevcut sayfaların sonuna eklenir.</p>
          <SubmitButton pendingLabel="Yükleniyor…">Sayfaları ekle</SubmitButton>
        </ActionForm>
      </Card>

      {canDelete ? (
        <Card title="Tehlikeli bölge" className="mt-6 border-red-200 dark:border-red-900">
          <p className="mb-3 text-sm text-neutral-700 dark:text-neutral-300">Bölüm, {formatNumber(pages.length)} sayfası ve yüklenen görselleriyle birlikte kalıcı olarak silinir.</p>
          <ConfirmButton action={deleteChapter} fields={{ id: c.id }} prompt={`Bölüm ${chapterNo(c.number)} kalıcı olarak silinsin mi?`} confirmLabel="Evet, bölümü sil">
            Bölümü sil
          </ConfirmButton>
        </Card>
      ) : null}
    </>
  );
}
