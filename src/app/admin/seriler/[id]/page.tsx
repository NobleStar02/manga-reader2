import type { Metadata } from "next";
import { Suspense } from "react";
import { asc, eq, sql } from "drizzle-orm";
import { notFound } from "next/navigation";
import { PageSkeleton } from "@/components/admin/page-skeleton";
import { SeriesForm } from "@/components/admin/series-form";
import { Alert, Badge, Card, ConfirmButton, LinkButton, PageHeader, formatDateTime, formatNumber } from "@/components/admin/ui";
import { db, schema } from "@/db";
import { deleteSeries, updateSeries } from "@/lib/actions/admin-content";
import { can, requirePermission } from "@/lib/session";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Seriyi düzenle" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export default function EditSeriesPage(props: Props) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EditSeries {...props} />
    </Suspense>
  );
}

async function EditSeries({ params, searchParams }: Props) {
  const { id: raw } = await params;
  const s = await requirePermission("content.manage", `/admin/seriler/${raw}`);
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const sp = await searchParams;

  const [row] = await db.select().from(schema.series).where(eq(schema.series.id, id));
  if (!row) notFound();
  const [genres, selected, settings, chapterCount, pageCount] = await Promise.all([
    db.select({ id: schema.genre.id, name: schema.genre.name }).from(schema.genre).orderBy(asc(schema.genre.name)),
    db.select({ id: schema.seriesGenre.genreId }).from(schema.seriesGenre).where(eq(schema.seriesGenre.seriesId, id)),
    getSettings(),
    db.$count(schema.chapter, eq(schema.chapter.seriesId, id)),
    db
      .select({ n: sql<number>`count(*)` })
      .from(schema.page)
      .innerJoin(schema.chapter, eq(schema.page.chapterId, schema.chapter.id))
      .where(eq(schema.chapter.seriesId, id))
      .then((r) => Number(r[0]?.n ?? 0)),
  ]);
  const canDelete = can(s.user.role, "content.delete");

  return (
    <>
      <PageHeader
        title={row.title}
        description={
          <span className="inline-flex flex-wrap items-center gap-2">
            {row.published ? <Badge tone="green">Yayında</Badge> : <Badge>Taslak</Badge>}
            <span>
              {formatNumber(chapterCount)} bölüm · {formatNumber(row.views)} görüntülenme · Güncellendi: {formatDateTime(row.updatedAt)}
            </span>
          </span>
        }
        back={{ href: "/admin/seriler", label: "Seriler" }}
        actions={
          <>
            <LinkButton href={`/admin/seriler/${id}/bolumler`} variant="primary">
              Bölümler
            </LinkButton>
            <LinkButton href={`/series/${row.slug}`} external>
              Sitede görüntüle ↗
            </LinkButton>
          </>
        }
      />
      {sp.kaydedildi ? <Alert tone="success">Seri oluşturuldu. Şimdi bölüm ekleyebilirsiniz.</Alert> : null}

      <Card>
        <SeriesForm
          action={updateSeries}
          genres={genres}
          maxUploadMb={settings.maxUploadMb}
          values={{
            id: row.id,
            title: row.title,
            slug: row.slug,
            altTitles: row.altTitles,
            author: row.author,
            artist: row.artist,
            description: row.description,
            status: row.status,
            direction: row.direction,
            coverUrl: row.coverUrl,
            published: row.published,
            genreIds: selected.map((g) => g.id),
          }}
        />
      </Card>

      {canDelete ? (
        <Card title="Tehlikeli bölge" className="mt-6 border-red-200 dark:border-red-900">
          <p className="mb-3 text-sm text-neutral-700 dark:text-neutral-300">
            Seri; {formatNumber(chapterCount)} bölüm, {formatNumber(pageCount)} sayfa, yorumlar, puanlar ve favorilerle birlikte kalıcı olarak silinir. Yüklenen görseller de silinir.
          </p>
          <ConfirmButton action={deleteSeries} fields={{ id: row.id }} prompt={`"${row.title}" kalıcı olarak silinsin mi?`} confirmLabel="Evet, seriyi sil">
            Seriyi sil
          </ConfirmButton>
        </Card>
      ) : null}
    </>
  );
}
