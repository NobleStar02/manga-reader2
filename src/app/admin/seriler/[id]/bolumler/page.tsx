import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { desc, eq, sql } from "drizzle-orm";
import { notFound } from "next/navigation";
import { chapterNo, isScheduled } from "@/components/admin/content-options";
import { PageSkeleton } from "@/components/admin/page-skeleton";
import { Alert, Badge, EmptyState, LinkButton, PageHeader, Table, Td, Th, focusRing, formatDateTime, formatNumber } from "@/components/admin/ui";
import { db, schema } from "@/db";
import { requirePermission } from "@/lib/session";

export const metadata: Metadata = { title: "Bölümler" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export default function ChaptersPage(props: Props) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Chapters {...props} />
    </Suspense>
  );
}

async function Chapters({ params, searchParams }: Props) {
  const { id: raw } = await params;
  await requirePermission("content.manage", `/admin/seriler/${raw}/bolumler`);
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const sp = await searchParams;
  const [s] = await db.select({ id: schema.series.id, title: schema.series.title, slug: schema.series.slug }).from(schema.series).where(eq(schema.series.id, id));
  if (!s) notFound();

  const { chapter, page } = schema;
  const rows = await db
    .select({
      id: chapter.id,
      number: chapter.number,
      title: chapter.title,
      publishAt: chapter.publishAt,
      views: chapter.views,
      pages: sql<number>`(select count(*) from ${page} where ${page.chapterId} = ${chapter.id})`,
    })
    .from(chapter)
    .where(eq(chapter.seriesId, id))
    .orderBy(desc(chapter.number));

  return (
    <>
      <PageHeader
        title={`${s.title}: Bölümler`}
        description={`${formatNumber(rows.length)} bölüm`}
        back={{ href: `/admin/seriler/${id}`, label: s.title }}
        actions={
          <LinkButton href={`/admin/seriler/${id}/bolumler/yeni`} variant="primary">
            + Yeni bölüm
          </LinkButton>
        }
      />
      {sp.silindi ? <Alert tone="success">Bölüm silindi.</Alert> : null}

      {rows.length === 0 ? (
        <EmptyState
          title="Bu seride henüz bölüm yok."
          action={
            <LinkButton href={`/admin/seriler/${id}/bolumler/yeni`} variant="primary">
              İlk bölümü ekle
            </LinkButton>
          }
        />
      ) : (
        <Table caption={`${s.title} bölümleri`}>
          <thead>
            <tr>
              <Th>No</Th>
              <Th>Başlık</Th>
              <Th align="right">Sayfa</Th>
              <Th>Yayın zamanı</Th>
              <Th align="right">Görüntülenme</Th>
              <Th>
                <span className="sr-only">İşlemler</span>
              </Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const scheduled = isScheduled(r.publishAt);
              return (
                <tr key={r.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/50">
                  <Td className="font-semibold tabular-nums">{chapterNo(r.number)}</Td>
                  <Td>
                    <Link href={`/admin/seriler/${id}/bolumler/${r.id}`} className={`rounded hover:underline ${focusRing}`}>
                      {r.title || <span className="text-neutral-500 italic">Başlıksız</span>}
                    </Link>
                  </Td>
                  <Td align="right" className="tabular-nums">
                    {Number(r.pages) === 0 ? <Badge tone="red">0</Badge> : formatNumber(Number(r.pages))}
                  </Td>
                  <Td className="whitespace-nowrap">
                    <span className="text-xs">{formatDateTime(r.publishAt)}</span> {scheduled ? <Badge tone="amber">Zamanlanmış</Badge> : null}
                  </Td>
                  <Td align="right" className="tabular-nums">
                    {formatNumber(r.views)}
                  </Td>
                  <Td>
                    <div className="flex justify-end gap-2">
                      <LinkButton href={`/admin/seriler/${id}/bolumler/${r.id}`} size="sm">
                        Düzenle
                      </LinkButton>
                      <LinkButton href={`/read/${s.slug}/${chapterNo(r.number)}`} size="sm" external>
                        Görüntüle ↗
                      </LinkButton>
                    </div>
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}
    </>
  );
}
