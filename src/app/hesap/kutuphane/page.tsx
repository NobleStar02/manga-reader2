import { and, desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import FavoriteCard from "@/components/account/FavoriteCard";
import { formatDate } from "@/components/account/format";
import PageHeader, { EmptyState } from "@/components/account/PageHeader";
import { linkCls } from "@/components/account/ui";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Kütüphanem" };

export default async function LibraryPage() {
  const s = await requireUser("/hesap/kutuphane");
  const { favorite, series } = schema;
  const rows = await db
    .select({
      seriesId: series.id,
      slug: series.slug,
      title: series.title,
      coverUrl: series.coverUrl,
      notify: favorite.notify,
      createdAt: favorite.createdAt,
    })
    .from(favorite)
    .innerJoin(series, eq(series.id, favorite.seriesId))
    .where(and(eq(favorite.userId, s.user.id), eq(series.published, true)))
    .orderBy(desc(favorite.createdAt));

  return (
    <>
      <PageHeader title="Kütüphanem" description="Favorilediğiniz seriler. Her seri için yeni bölüm bildirimlerini açıp kapatabilirsiniz." />
      {rows.length === 0 ? (
        <EmptyState>
          Kütüphaneniz boş. Bir seri sayfasında favori düğmesine basarak ekleyebilirsiniz.{" "}
          <Link href="/" className={linkCls}>
            Serilere göz atın
          </Link>
        </EmptyState>
      ) : (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {rows.map((r) => (
            <FavoriteCard
              key={r.seriesId}
              item={{ seriesId: r.seriesId, slug: r.slug, title: r.title, coverUrl: r.coverUrl, notify: r.notify, addedAt: formatDate(r.createdAt) }}
            />
          ))}
        </ul>
      )}
    </>
  );
}
