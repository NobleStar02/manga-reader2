import type { Metadata } from "next";
import { Suspense } from "react";
import { asc } from "drizzle-orm";
import { PageSkeleton } from "@/components/admin/page-skeleton";
import { EMPTY_SERIES, SeriesForm } from "@/components/admin/series-form";
import { Card, PageHeader } from "@/components/admin/ui";
import { db, schema } from "@/db";
import { createSeries } from "@/lib/actions/admin-content";
import { requirePermission } from "@/lib/session";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Yeni seri" };

export default function NewSeriesPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NewSeries />
    </Suspense>
  );
}

async function NewSeries() {
  await requirePermission("content.manage", "/admin/seriler/yeni");
  const [genres, settings] = await Promise.all([db.select({ id: schema.genre.id, name: schema.genre.name }).from(schema.genre).orderBy(asc(schema.genre.name)), getSettings()]);
  return (
    <>
      <PageHeader title="Yeni seri" back={{ href: "/admin/seriler", label: "Seriler" }} />
      <Card>
        <SeriesForm action={createSeries} values={EMPTY_SERIES} genres={genres} maxUploadMb={settings.maxUploadMb} />
      </Card>
    </>
  );
}
