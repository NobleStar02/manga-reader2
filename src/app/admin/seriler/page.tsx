import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { and, desc, eq, like, or, sql, type SQL } from "drizzle-orm";
import { SERIES_STATUSES, STATUS_LABELS, statusLabel } from "@/components/admin/content-options";
import { PageSkeleton } from "@/components/admin/page-skeleton";
import {
  Alert,
  Badge,
  EmptyState,
  Input,
  LinkButton,
  PageHeader,
  Pagination,
  Select,
  Table,
  Td,
  Th,
  buttonClass,
  focusRing,
  formatDateTime,
  formatNumber,
} from "@/components/admin/ui";
import { db, schema } from "@/db";
import { requirePermission } from "@/lib/session";

export const metadata: Metadata = { title: "Seriler" };

const PER_PAGE = 20;
const { series, chapter } = schema;

type SP = Promise<Record<string, string | string[] | undefined>>;

export default function SeriesListPage({ searchParams }: { searchParams: SP }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SeriesList searchParams={searchParams} />
    </Suspense>
  );
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

async function SeriesList({ searchParams }: { searchParams: SP }) {
  await requirePermission("content.manage", "/admin/seriler");
  const sp = await searchParams;
  const q = one(sp.q).trim().slice(0, 100);
  const durum = (SERIES_STATUSES as readonly string[]).includes(one(sp.durum)) ? one(sp.durum) : "";
  const yayin = one(sp.yayin) === "1" || one(sp.yayin) === "0" ? one(sp.yayin) : "";
  const requested = Math.max(1, Number.parseInt(one(sp.sayfa), 10) || 1);

  const conds: SQL[] = [];
  if (q) {
    const pat = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    conds.push(
      or(
        sql`${series.title} like ${pat} escape '\\'`,
        sql`${series.slug} like ${pat} escape '\\'`,
        sql`${series.author} like ${pat} escape '\\'`,
        like(series.altTitles, pat),
      )!,
    );
  }
  if (durum) conds.push(eq(series.status, durum));
  if (yayin) conds.push(eq(series.published, yayin === "1"));
  const where = conds.length ? and(...conds) : undefined;

  const total = await db.$count(series, where);
  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));
  const current = Math.min(requested, totalPages);
  const rows = await db
    .select({
      id: series.id,
      slug: series.slug,
      title: series.title,
      author: series.author,
      coverUrl: series.coverUrl,
      status: series.status,
      published: series.published,
      views: series.views,
      updatedAt: series.updatedAt,
      chapters: sql<number>`(select count(*) from ${chapter} where ${chapter.seriesId} = ${series.id})`,
    })
    .from(series)
    .where(where)
    .orderBy(desc(series.updatedAt), desc(series.id))
    .limit(PER_PAGE)
    .offset((current - 1) * PER_PAGE);

  const filtered = !!(q || durum || yayin);

  return (
    <>
      <PageHeader
        title="Seriler"
        description={`${formatNumber(total)} seri${filtered ? " (filtreli)" : ""}`}
        actions={
          <LinkButton href="/admin/seriler/yeni" variant="primary">
            + Yeni seri
          </LinkButton>
        }
      />
      {one(sp.silindi) ? <Alert tone="success">Seri silindi.</Alert> : null}

      <form method="get" action="/admin/seriler" role="search" aria-label="Seri arama" className="mb-4 flex flex-wrap items-end gap-3">
        <div className="min-w-48 flex-1">
          <label htmlFor="q" className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-400">
            Ara (başlık, slug, yazar)
          </label>
          <Input id="q" name="q" type="search" defaultValue={q} placeholder="ör. Yıldız" />
        </div>
        <div>
          <label htmlFor="durum" className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-400">
            Durum
          </label>
          <Select id="durum" name="durum" defaultValue={durum}>
            <option value="">Tümü</option>
            {SERIES_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <label htmlFor="yayin" className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-400">
            Yayın
          </label>
          <Select id="yayin" name="yayin" defaultValue={yayin}>
            <option value="">Tümü</option>
            <option value="1">Yayında</option>
            <option value="0">Taslak</option>
          </Select>
        </div>
        <button type="submit" className={buttonClass("secondary")}>
          Filtrele
        </button>
        {filtered ? (
          <Link href="/admin/seriler" className={`rounded py-2 text-sm text-neutral-600 hover:underline dark:text-neutral-400 ${focusRing}`}>
            Temizle
          </Link>
        ) : null}
      </form>

      {rows.length === 0 ? (
        <EmptyState
          title={filtered ? "Aramanızla eşleşen seri yok." : "Henüz seri yok."}
          action={
            filtered ? undefined : (
              <LinkButton href="/admin/seriler/yeni" variant="primary">
                İlk seriyi ekle
              </LinkButton>
            )
          }
        />
      ) : (
        <Table caption="Seriler">
          <thead>
            <tr>
              <Th className="w-14">
                <span className="sr-only">Kapak</span>
              </Th>
              <Th>Başlık</Th>
              <Th>Durum</Th>
              <Th>Yayın</Th>
              <Th align="right">Bölüm</Th>
              <Th align="right">Görüntülenme</Th>
              <Th>Güncellendi</Th>
              <Th>
                <span className="sr-only">İşlemler</span>
              </Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/50">
                <Td>
                  {r.coverUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={r.coverUrl} alt="" width={40} height={60} loading="lazy" className="h-15 w-10 rounded bg-neutral-200 object-cover dark:bg-neutral-800" />
                  ) : (
                    <div className="h-15 w-10 rounded bg-neutral-200 dark:bg-neutral-800" aria-hidden="true" />
                  )}
                </Td>
                <Td>
                  <Link href={`/admin/seriler/${r.id}`} className={`rounded font-medium text-neutral-900 hover:underline dark:text-neutral-100 ${focusRing}`}>
                    {r.title}
                  </Link>
                  <div className="text-xs text-neutral-500 dark:text-neutral-400">
                    {r.slug}
                    {r.author ? ` · ${r.author}` : ""}
                  </div>
                </Td>
                <Td>{statusLabel(r.status)}</Td>
                <Td>{r.published ? <Badge tone="green">Yayında</Badge> : <Badge>Taslak</Badge>}</Td>
                <Td align="right" className="tabular-nums">
                  {formatNumber(Number(r.chapters))}
                </Td>
                <Td align="right" className="tabular-nums">
                  {formatNumber(r.views)}
                </Td>
                <Td className="whitespace-nowrap text-xs">{formatDateTime(r.updatedAt)}</Td>
                <Td>
                  <div className="flex justify-end gap-2">
                    <LinkButton href={`/admin/seriler/${r.id}`} size="sm">
                      Düzenle
                    </LinkButton>
                    <LinkButton href={`/admin/seriler/${r.id}/bolumler`} size="sm">
                      Bölümler
                    </LinkButton>
                  </div>
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}

      <Pagination page={current} totalPages={totalPages} basePath="/admin/seriler" pageParam="sayfa" query={{ q, durum, yayin }} />
    </>
  );
}
